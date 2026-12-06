"""Shared authorization boundary (owned by Person 2 / accounts).

Published interface — signatures unchanged from the team skeleton:

    Actor(user_id)                                 who is making the request (verified server-side)
    require_actor()                                use as Depends(require_actor); 401 if not signed in
    require_officer(actor, organization_id)        403 unless actor is an officer of that organization

Example in another feature:

    from fastapi import Depends
    from ..accounts.dependencies import Actor, require_actor, require_officer

    @router.post("/posts", status_code=201)
    def create_post(post: PostCreate, actor: Actor = Depends(require_actor)):
        require_officer(actor, post.organization_id)
        # created_by = actor.user_id  <- never take a user id from the request body

Optional extras (additive): pass `conn` to require_officer to reuse your request's connection;
`optional_actor` for public routes that show more when signed in; `require_member`,
`member_org_ids`, `require_post_officer`; and the `CurrentActor` / `OptionalActor` / `Db` aliases.
Tests can replace auth with `app.dependency_overrides[require_actor] = lambda: Actor(user_id=...)`.
"""
from contextlib import contextmanager
from dataclasses import dataclass
from typing import Annotated, Iterator, Literal
from uuid import UUID

import psycopg
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from psycopg.rows import dict_row

from ...config import settings
from ...database import get_connection
from .security import decode_access_token

Role = Literal["member", "officer"]
Db = Annotated[psycopg.Connection, Depends(get_connection)]

_bearer = HTTPBearer(auto_error=False, description="Paste the access_token from /api/auth/login")


@dataclass(frozen=True)
class Actor:
    user_id: UUID
    email: str = ""
    display_name: str = ""


def _unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"})


def _resolve(conn: psycopg.Connection, creds: HTTPAuthorizationCredentials | None) -> Actor | None:
    if creds is None:
        return None
    decoded = decode_access_token(creds.credentials)
    if decoded is None:
        raise _unauthorized("Invalid or expired token")
    user_id, version = decoded
    with conn.cursor(row_factory=dict_row) as cur:
        row = cur.execute("SELECT email, display_name, token_version FROM users WHERE id = %s",
                          (user_id,)).fetchone()
    if row is None or row["token_version"] != version:
        raise _unauthorized("Session is no longer valid; log in again")
    return Actor(user_id=user_id, email=row["email"], display_name=row["display_name"])


def require_actor(conn: Db,
                  creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]) -> Actor:
    """Use Depends(require_actor) in protected routes. 401 unless a valid Bearer token is sent."""
    actor = _resolve(conn, creds)
    if actor is None:
        raise _unauthorized()
    return actor


def optional_actor(conn: Db,
                   creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]) -> Actor | None:
    """For public routes that show more to signed-in users. None when signed out; 401 only for a bad token."""
    return _resolve(conn, creds)


CurrentActor = Annotated[Actor, Depends(require_actor)]
OptionalActor = Annotated[Actor | None, Depends(optional_actor)]


@contextmanager
def _use(conn: psycopg.Connection | None) -> Iterator[psycopg.Connection]:
    if conn is not None:
        yield conn
    else:
        with psycopg.connect(settings.database_url) as own:
            yield own


def get_role(conn: psycopg.Connection, user_id: UUID, organization_id: UUID) -> Role | None:
    row = conn.execute(
        "SELECT role FROM organization_members WHERE organization_id = %s AND user_id = %s",
        (organization_id, user_id)).fetchone()
    return row[0] if row else None


def require_officer(actor: Actor, organization_id: UUID, conn: psycopg.Connection | None = None) -> None:
    """Verify server-side officer membership; never accept a client role as proof. 403 otherwise."""
    with _use(conn) as c:
        if get_role(c, actor.user_id, organization_id) != "officer":
            raise HTTPException(status.HTTP_403_FORBIDDEN, "Only organization officers can do this")


def require_member(actor: Actor, organization_id: UUID, conn: psycopg.Connection | None = None) -> Role:
    """403 unless the actor is a member or officer. Returns the role."""
    with _use(conn) as c:
        role = get_role(c, actor.user_id, organization_id)
    if role is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You are not a member of this organization")
    return role


def member_org_ids(actor: Actor | None, conn: psycopg.Connection | None = None) -> set[UUID]:
    """Organizations the actor belongs to (any role); empty when signed out. For members-only posts."""
    if actor is None:
        return set()
    with _use(conn) as c:
        rows = c.execute("SELECT organization_id FROM organization_members WHERE user_id = %s",
                         (actor.user_id,)).fetchall()
    return {r[0] for r in rows}


def require_post_officer(actor: Actor, post_id: UUID, conn: psycopg.Connection | None = None) -> UUID:
    """404 if the post doesn't exist, 403 unless the actor is an officer of its organization.
    Returns the post's organization id. For edit/delete/availability routes."""
    with _use(conn) as c:
        row = c.execute("SELECT organization_id FROM posts WHERE id = %s", (post_id,)).fetchone()
        if row is None:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
        require_officer(actor, row[0], c)
    return row[0]
