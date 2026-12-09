from uuid import UUID

import psycopg
from fastapi import APIRouter, BackgroundTasks, HTTPException, Request, Response, status
from psycopg.rows import dict_row

from .settings import auth_settings as settings
from .dependencies import CurrentActor, Db, get_role, require_officer
from .schemas import (LoginRequest, Me, MemberAdd, MemberRead, OrganizationCreate, OrganizationRead,
                      OrganizationUpdate, PasswordChange, PasswordResetConfirm, PasswordResetRequest, ProfileUpdate, RegisterRequest, RoleUpdate,
                      TokenResponse)
from .password_reset import create_reset_token, decode_reset_token, limit_attempt, reset_origin, send_reset_email
from .security import create_access_token, hash_password, verify_password

router = APIRouter(tags=["accounts"])


# ---------- helpers ----------

def _load_me(conn: psycopg.Connection, user_id: UUID) -> Me:
    with conn.cursor(row_factory=dict_row) as cur:
        user = cur.execute("SELECT id, email, display_name, created_at FROM users WHERE id = %s",
                           (user_id,)).fetchone()
        memberships = cur.execute(
            """SELECT m.organization_id, o.name AS organization_name, m.role, m.joined_at
               FROM organization_members m JOIN organizations o ON o.id = m.organization_id
               WHERE m.user_id = %s ORDER BY o.name""", (user_id,)).fetchall()
    return Me(**user, memberships=memberships)


def _token_response(conn: psycopg.Connection, user_id: UUID, token_version: int) -> TokenResponse:
    token, expires_in = create_access_token(user_id, token_version)
    return TokenResponse(access_token=token, expires_in=expires_in, user=_load_me(conn, user_id))


def _email_allowed(email: str) -> bool:
    domains = settings.email_domains
    if not domains:
        return True
    host = email.rsplit("@", 1)[1].lower()
    return any(host == d or host.endswith("." + d) for d in domains)


def _get_org(conn: psycopg.Connection, org_id: UUID, viewer_id: UUID | None) -> OrganizationRead:
    with conn.cursor(row_factory=dict_row) as cur:
        row = cur.execute(
            """SELECT o.id, o.name, o.description, o.join_policy, o.created_at,
                      (SELECT count(*) FROM organization_members m WHERE m.organization_id = o.id) AS member_count,
                      (SELECT role FROM organization_members m WHERE m.organization_id = o.id AND m.user_id = %s) AS my_role
               FROM organizations o WHERE o.id = %s""", (viewer_id, org_id)).fetchone()
    if row is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Organization not found")
    return OrganizationRead(**row)


def _officer_count(conn: psycopg.Connection, org_id: UUID) -> int:
    # Lock the org's officer rows so two concurrent demotions can't both pass the check.
    rows = conn.execute("""SELECT user_id FROM organization_members
                           WHERE organization_id = %s AND role = 'officer' FOR UPDATE""", (org_id,)).fetchall()
    return len(rows)


def _list_members(conn: psycopg.Connection, org_id: UUID) -> list[MemberRead]:
    with conn.cursor(row_factory=dict_row) as cur:
        rows = cur.execute(
            """SELECT m.user_id, u.email, u.display_name, m.role, m.joined_at
               FROM organization_members m JOIN users u ON u.id = m.user_id
               WHERE m.organization_id = %s ORDER BY m.role DESC, u.display_name""", (org_id,)).fetchall()
    return [MemberRead(**r) for r in rows]


# ---------- authentication ----------

@router.post("/auth/register", response_model=TokenResponse, status_code=201)
def register(body: RegisterRequest, conn: Db):
    email = body.email.lower()
    if not _email_allowed(email):
        raise HTTPException(status.HTTP_400_BAD_REQUEST,
                            "Use your UMD email (" + ", ".join("@" + d for d in settings.email_domains) + ")")
    try:
        row = conn.execute(
            "INSERT INTO users (email, display_name, password_hash) VALUES (%s, %s, %s) RETURNING id, token_version",
            (email, body.display_name, hash_password(body.password))).fetchone()
    except psycopg.errors.UniqueViolation:
        conn.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "An account with this email already exists")
    conn.execute("INSERT INTO user_preferences (user_id) VALUES (%s) ON CONFLICT DO NOTHING", (row[0],))
    conn.commit()
    return _token_response(conn, row[0], row[1])


@router.post("/auth/login", response_model=TokenResponse)
def login(body: LoginRequest, conn: Db):
    row = conn.execute("SELECT id, password_hash, token_version FROM users WHERE email = %s",
                       (body.email.lower(),)).fetchone()
    if not verify_password(body.password, row[1] if row else None):
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Incorrect email or password")
    return _token_response(conn, row[0], row[2])


@router.post("/auth/password-reset", status_code=202)
def request_password_reset(body: PasswordResetRequest, request: Request, tasks: BackgroundTasks, conn: Db):
    origin = reset_origin()
    if origin is None:
        raise HTTPException(503, "Password reset email is unavailable. Contact the TerpBites team.")
    limit_attempt("request-ip", request.client.host if request.client else "", 15)
    email = body.email.lower()
    limit_attempt("request-email", email, 3)
    row = conn.execute("SELECT id, token_version FROM users WHERE email = %s", (email,)).fetchone()
    if row:
        tasks.add_task(send_reset_email, email, origin, create_reset_token(*row))
    return {"message": "If an account exists for that email, a reset link will be sent.",
            "local_inbox": settings.reset_local_inbox}


@router.post("/auth/password-reset/confirm", status_code=204)
def confirm_password_reset(body: PasswordResetConfirm, request: Request, conn: Db):
    limit_attempt("confirm-ip", request.client.host if request.client else "", 20)
    actor = decode_reset_token(body.token)
    invalid = HTTPException(400, "This reset link is invalid, expired, or already used. Request a new one.")
    if actor is None:
        raise invalid
    user_id, version = actor
    updated = conn.execute(
        """UPDATE users SET password_hash = %s, token_version = token_version + 1
           WHERE id = %s AND token_version = %s RETURNING id""",
        (hash_password(body.new_password), user_id, version),
    ).fetchone()
    if updated is None:
        raise invalid
    conn.commit()
    return Response(status_code=204)


@router.post("/auth/logout-all", status_code=204)
def logout_everywhere(user: CurrentActor, conn: Db):
    """Invalidate every token issued so far for this account. (Normal logout = forget the token client-side.)"""
    conn.execute("UPDATE users SET token_version = token_version + 1 WHERE id = %s", (user.user_id,))
    conn.commit()
    return Response(status_code=204)


# ---------- own account ----------

@router.get("/accounts/me", response_model=Me)
def current_user(user: CurrentActor, conn: Db):
    return _load_me(conn, user.user_id)


@router.patch("/accounts/me", response_model=Me)
def update_profile(body: ProfileUpdate, user: CurrentActor, conn: Db):
    name = body.display_name.strip()
    if not name:
        raise HTTPException(422, "Display name cannot be blank")
    conn.execute("UPDATE users SET display_name = %s WHERE id = %s", (name, user.user_id))
    conn.commit()
    return _load_me(conn, user.user_id)


@router.post("/accounts/me/password", response_model=TokenResponse)
def change_password(body: PasswordChange, user: CurrentActor, conn: Db):
    """Changes the password, signs out other sessions, and returns a fresh token for this one."""
    current_hash = conn.execute("SELECT password_hash FROM users WHERE id = %s", (user.user_id,)).fetchone()[0]
    if not verify_password(body.current_password, current_hash):
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Current password is incorrect")
    version = conn.execute(
        "UPDATE users SET password_hash = %s, token_version = token_version + 1 WHERE id = %s RETURNING token_version",
        (hash_password(body.new_password), user.user_id)).fetchone()[0]
    conn.commit()
    return _token_response(conn, user.user_id, version)


# ---------- organizations ----------

@router.get("/organizations", response_model=list[OrganizationRead])
def list_organizations(user: CurrentActor, conn: Db, q: str | None = None):
    with conn.cursor(row_factory=dict_row) as cur:
        rows = cur.execute(
            """SELECT o.id, o.name, o.description, o.join_policy, o.created_at,
                      (SELECT count(*) FROM organization_members m WHERE m.organization_id = o.id) AS member_count,
                      (SELECT role FROM organization_members m WHERE m.organization_id = o.id AND m.user_id = %s) AS my_role
               FROM organizations o
               WHERE %s::text IS NULL OR o.name ILIKE '%%' || %s || '%%'
               ORDER BY o.name LIMIT 200""",
            (user.user_id, q, q)).fetchall()
    return [OrganizationRead(**r) for r in rows]


@router.post("/organizations", response_model=OrganizationRead, status_code=201)
def create_organization(body: OrganizationCreate, user: CurrentActor, conn: Db):
    """Any signed-in user can register an organization and becomes its first officer."""
    try:
        org_id = conn.execute(
            "INSERT INTO organizations (name, description, join_policy) VALUES (%s, %s, %s) RETURNING id",
            (body.name.strip(), body.description.strip(), body.join_policy)).fetchone()[0]
    except psycopg.errors.UniqueViolation:
        conn.rollback()
        raise HTTPException(status.HTTP_409_CONFLICT, "An organization with this name already exists")
    conn.execute("INSERT INTO organization_members (organization_id, user_id, role) VALUES (%s, %s, 'officer')",
                 (org_id, user.user_id))
    conn.commit()
    return _get_org(conn, org_id, user.user_id)


@router.get("/organizations/{organization_id}", response_model=OrganizationRead)
def get_organization(organization_id: UUID, user: CurrentActor, conn: Db):
    return _get_org(conn, organization_id, user.user_id)


@router.patch("/organizations/{organization_id}", response_model=OrganizationRead)
def update_organization(organization_id: UUID, body: OrganizationUpdate, user: CurrentActor, conn: Db):
    _get_org(conn, organization_id, user.user_id)  # 404 first
    require_officer(user, organization_id, conn)
    fields = body.model_dump(exclude_unset=True, exclude_none=True)
    if fields:
        sets = ", ".join(f"{k} = %s" for k in fields)  # keys come from the schema, not the client
        try:
            conn.execute(f"UPDATE organizations SET {sets} WHERE id = %s",
                         (*[v.strip() if isinstance(v, str) else v for v in fields.values()], organization_id))
        except psycopg.errors.UniqueViolation:
            conn.rollback()
            raise HTTPException(status.HTTP_409_CONFLICT, "An organization with this name already exists")
        conn.commit()
    return _get_org(conn, organization_id, user.user_id)


# ---------- memberships ----------

@router.post("/organizations/{organization_id}/join", response_model=OrganizationRead)
def join_organization(organization_id: UUID, user: CurrentActor, conn: Db):
    org = _get_org(conn, organization_id, user.user_id)
    if org.my_role is None:
        if org.join_policy != "open":
            raise HTTPException(status.HTTP_403_FORBIDDEN, "This organization is invite-only; ask an officer to add you")
        conn.execute("""INSERT INTO organization_members (organization_id, user_id, role)
                        VALUES (%s, %s, 'member') ON CONFLICT DO NOTHING""", (organization_id, user.user_id))
        conn.commit()
    return _get_org(conn, organization_id, user.user_id)


@router.get("/organizations/{organization_id}/members", response_model=list[MemberRead])
def list_members(organization_id: UUID, user: CurrentActor, conn: Db):
    """Officers only: the roster includes members' emails."""
    _get_org(conn, organization_id, user.user_id)
    require_officer(user, organization_id, conn)
    return _list_members(conn, organization_id)


@router.post("/organizations/{organization_id}/members", response_model=list[MemberRead], status_code=201)
def add_member(organization_id: UUID, body: MemberAdd, user: CurrentActor, conn: Db):
    """Officers add an existing account by email (works for invite-only orgs too)."""
    _get_org(conn, organization_id, user.user_id)
    require_officer(user, organization_id, conn)
    target = conn.execute("SELECT id FROM users WHERE email = %s", (body.email.lower(),)).fetchone()
    if target is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No TerpBites account uses that email yet")
    if get_role(conn, target[0], organization_id) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "That user is already a member")
    conn.execute("INSERT INTO organization_members (organization_id, user_id, role) VALUES (%s, %s, %s)",
                 (organization_id, target[0], body.role))
    conn.commit()
    return _list_members(conn, organization_id)


@router.patch("/organizations/{organization_id}/members/{user_id}", response_model=list[MemberRead])
def change_role(organization_id: UUID, user_id: UUID, body: RoleUpdate, user: CurrentActor, conn: Db):
    _get_org(conn, organization_id, user.user_id)
    require_officer(user, organization_id, conn)
    current = get_role(conn, user_id, organization_id)
    if current is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "That user is not a member")
    if current == "officer" and body.role == "member" and _officer_count(conn, organization_id) <= 1:
        raise HTTPException(status.HTTP_409_CONFLICT, "An organization needs at least one officer")
    conn.execute("UPDATE organization_members SET role = %s WHERE organization_id = %s AND user_id = %s",
                 (body.role, organization_id, user_id))
    conn.commit()
    return _list_members(conn, organization_id)


@router.delete("/organizations/{organization_id}/members/{user_id}", status_code=204)
def remove_member(organization_id: UUID, user_id: UUID, user: CurrentActor, conn: Db):
    """Officers can remove anyone; anyone can remove themselves (leave)."""
    _get_org(conn, organization_id, user.user_id)
    if user_id != user.user_id:
        require_officer(user, organization_id, conn)
    current = get_role(conn, user_id, organization_id)
    if current is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "That user is not a member")
    if current == "officer" and _officer_count(conn, organization_id) <= 1:
        raise HTTPException(status.HTTP_409_CONFLICT,
                            "An organization needs at least one officer; promote someone else first")
    conn.execute("DELETE FROM organization_members WHERE organization_id = %s AND user_id = %s",
                 (organization_id, user_id))
    conn.commit()
    return Response(status_code=204)
