"""Database-backed posts. Availability writes belong to the availability feature."""
from datetime import datetime, timezone
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response
from psycopg.rows import dict_row
from pydantic import ValidationError

from ..accounts.dependencies import CurrentActor, Db, OptionalActor, get_role, require_officer
from .schemas import PostCreate, PostRead, PostUpdate

router = APIRouter(tags=["posts"])
_SELECT = "SELECT p.*, o.name AS organization_name FROM posts p JOIN organizations o ON o.id = p.organization_id"
_PUBLIC = "p.visibility = 'public' AND p.availability <> 'gone' AND p.expires_at > now()"


def _get(conn, post_id, *, lock=False):
    with conn.cursor(row_factory=dict_row) as cur:
        row = cur.execute(_SELECT + " WHERE p.id = %s" + (" FOR UPDATE OF p" if lock else ""), (post_id,)).fetchone()
    if row is None:
        raise HTTPException(404, "Post not found")
    return row


def _future(expires_at):
    if expires_at <= datetime.now(timezone.utc):
        raise HTTPException(422, "Expiration must be in the future")


def _public(row):
    return row["visibility"] == "public" and row["availability"] != "gone" and row["expires_at"] > datetime.now(timezone.utc)


@router.get("/posts", response_model=list[PostRead])
def list_posts(conn: Db):
    with conn.cursor(row_factory=dict_row) as cur:
        return cur.execute(_SELECT + " WHERE " + _PUBLIC + " ORDER BY p.starts_at, p.expires_at, p.id").fetchall()


@router.post("/posts", response_model=PostRead, status_code=201)
def create_post(post: PostCreate, actor: CurrentActor, conn: Db):
    require_officer(actor, post.organization_id, conn)
    _future(post.expires_at)
    data = post.model_dump()
    # All column names are fixed by the validated schema, not supplied by clients.
    columns = tuple(PostCreate.model_fields)
    row = conn.execute(
        "INSERT INTO posts (created_by, " + ", ".join(columns) + ") VALUES (" +
        ", ".join(["%s"] * (len(columns) + 1)) + ") RETURNING id",
        (actor.user_id, *(data[c] for c in columns)),
    ).fetchone()
    result = _get(conn, row[0])
    conn.commit()
    return result


@router.get("/posts/{post_id}", response_model=PostRead)
def get_post(post_id: UUID, actor: OptionalActor, conn: Db):
    row = _get(conn, post_id)
    if not _public(row) and (actor is None or get_role(conn, actor.user_id, row["organization_id"]) != "officer"):
        raise HTTPException(404, "Post not found")
    return row


@router.patch("/posts/{post_id}", response_model=PostRead)
def edit_post(post_id: UUID, post: PostUpdate, actor: CurrentActor, conn: Db):
    current = _get(conn, post_id, lock=True)
    require_officer(actor, current["organization_id"], conn)
    changes = post.model_dump(exclude_unset=True)
    if not changes:
        return current
    # Validate the complete merged object: partial timestamps still need a valid window.
    original = {k: current[k] for k in PostCreate.model_fields}
    try:
        validated = PostCreate.model_validate({**original, **changes}).model_dump()
    except ValidationError as exc:
        raise HTTPException(422, "; ".join(e["msg"] for e in exc.errors())) from exc
    if "expires_at" in changes:
        _future(validated["expires_at"])
    if validated["building"] != current["building"]:
        # Never leave a pin at a previous building. Explicit new coordinates are allowed.
        for key in ("latitude", "longitude"):
            if key not in changes:
                changes[key] = None
                validated[key] = None
    columns = tuple(changes)  # PostUpdate forbids unknown fields, including availability and organization_id.
    conn.execute("UPDATE posts SET " + ", ".join(f"{c} = %s" for c in columns) +
                 ", updated_at = now() WHERE id = %s", (*(validated[c] for c in columns), post_id))
    result = _get(conn, post_id)
    conn.commit()
    return result


@router.delete("/posts/{post_id}", status_code=204)
def delete_post(post_id: UUID, actor: CurrentActor, conn: Db):
    current = _get(conn, post_id, lock=True)
    require_officer(actor, current["organization_id"], conn)
    # The current schema has a non-cascading foreign key. Remove dependent advisory
    # reports in the same transaction, so a post with reports can also be deleted.
    conn.execute("DELETE FROM availability_reports WHERE post_id = %s", (post_id,))
    conn.execute("DELETE FROM posts WHERE id = %s", (post_id,))
    conn.commit()
    return Response(status_code=204)


@router.get("/organizations/{organization_id}/posts", response_model=list[PostRead])
def organization_posts(organization_id: UUID, actor: CurrentActor, conn: Db):
    require_officer(actor, organization_id, conn)
    with conn.cursor(row_factory=dict_row) as cur:
        return cur.execute(_SELECT + " WHERE p.organization_id = %s ORDER BY p.created_at DESC, p.id", (organization_id,)).fetchall()
