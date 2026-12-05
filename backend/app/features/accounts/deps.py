"""Authentication and permission dependencies for every feature.

Usage in another feature's routes:

    from ..accounts.deps import CurrentUser, OptionalUser, Db, require_officer

    @router.post("/posts", status_code=201)
    def create_post(post: PostCreate, user: CurrentUser, conn: Db):
        require_officer(conn, user, post.organization_id)   # 403 unless officer
        ...  # use user.id as created_by; never trust an id from the request body

Never trust client-supplied user ids: always use `user.id` from these dependencies.
"""
from dataclasses import dataclass
from typing import Annotated, Literal
from uuid import UUID

import psycopg
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from psycopg.rows import dict_row

from ...database import get_connection
from .security import decode_access_token

Role = Literal["member", "officer"]
Db = Annotated[psycopg.Connection, Depends(get_connection)]

_bearer = HTTPBearer(auto_error=False, description="Paste the access_token from /api/auth/login")


@dataclass(frozen=True)
class AuthUser:
    id: UUID
    email: str
    display_name: str
    token_version: int


def _unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"})


def _resolve_user(conn: psycopg.Connection, creds: HTTPAuthorizationCredentials | None) -> AuthUser | None:
    if creds is None:
        return None
    decoded = decode_access_token(creds.credentials)
    if decoded is None:
        raise _unauthorized("Invalid or expired token")
    user_id, version = decoded
    with conn.cursor(row_factory=dict_row) as cur:
        row = cur.execute("SELECT id, email, display_name, token_version FROM users WHERE id = %s",
                          (user_id,)).fetchone()
    if row is None or row["token_version"] != version:
        raise _unauthorized("Session is no longer valid; log in again")
    return AuthUser(**row)


def get_current_user(conn: Db,
                     creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]) -> AuthUser:
    user = _resolve_user(conn, creds)
    if user is None:
        raise _unauthorized()
    return user


def get_optional_user(conn: Db,
                      creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)]) -> AuthUser | None:
    """For public endpoints that show more to signed-in users (e.g. members-only posts)."""
    return _resolve_user(conn, creds)


CurrentUser = Annotated[AuthUser, Depends(get_current_user)]
OptionalUser = Annotated[AuthUser | None, Depends(get_optional_user)]


def get_role(conn: psycopg.Connection, user_id: UUID, organization_id: UUID) -> Role | None:
    row = conn.execute(
        "SELECT role FROM organization_members WHERE organization_id = %s AND user_id = %s",
        (organization_id, user_id)).fetchone()
    return row[0] if row else None


def member_org_ids(conn: psycopg.Connection, user_id: UUID) -> set[UUID]:
    """Organizations the user belongs to (any role). Useful for filtering members-only posts."""
    rows = conn.execute("SELECT organization_id FROM organization_members WHERE user_id = %s",
                        (user_id,)).fetchall()
    return {r[0] for r in rows}


def require_member(conn: psycopg.Connection, user: AuthUser, organization_id: UUID) -> Role:
    """403 unless the user is a member or officer of the organization. Returns the role."""
    role = get_role(conn, user.id, organization_id)
    if role is None:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "You are not a member of this organization")
    return role


def require_officer(conn: psycopg.Connection, user: AuthUser, organization_id: UUID) -> None:
    """403 unless the user is an officer of the organization."""
    if get_role(conn, user.id, organization_id) != "officer":
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Only organization officers can do this")


def require_post_officer(conn: psycopg.Connection, user: AuthUser, post_id: UUID) -> UUID:
    """404 if the post doesn't exist, 403 unless the user is an officer of the post's organization.
    Returns the post's organization id. Use for PATCH/DELETE /posts/{id} and availability updates."""
    row = conn.execute("SELECT organization_id FROM posts WHERE id = %s", (post_id,)).fetchone()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Post not found")
    require_officer(conn, user, row[0])
    return row[0]
