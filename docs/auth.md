# Authentication, accounts & permissions

## How it works
- Email + password accounts. Passwords are hashed with Argon2id (`pwdlib`); never stored or logged in plain text.
- Sign-up is limited to `ALLOWED_EMAIL_DOMAINS` (default `umd.edu,terpmail.umd.edu`; set it empty in `backend/.env` to allow any email for demos).
- Login returns a signed JWT (`Authorization: Bearer <token>`), valid for `JWT_EXPIRE_MINUTES` (default 7 days).
  The frontend keeps it in `localStorage` and `lib/api.ts` attaches it to every request.
- Every token carries the user's `token_version`. Changing your password or "log out everywhere" bumps it, which kills all older tokens.
- **Set `JWT_SECRET`** in `backend/.env` to a long random value (`python -c "import secrets; print(secrets.token_urlsafe(48))"`). The API logs a warning while it uses the built-in dev secret.

## Roles
| Who | Can |
|---|---|
| Anyone (signed out) | Browse public feed, list/view organizations |
| Signed-in student | Manage own profile/password, register an organization (becomes its officer), join open organizations, leave organizations |
| Organization **member** | Everything above; see that org's members-only posts (posts feature to implement) |
| Organization **officer** | Create/edit/delete that org's posts and availability (posts feature to implement), edit org details, view roster, add members by email, promote/demote, remove members |

An organization always keeps at least one officer (last officer can't be demoted, removed or leave).

## API
| Method & path | Auth | Notes |
|---|---|---|
| `POST /api/auth/register` | – | `{email, password (8+), display_name}` → `{access_token, expires_in, user}` |
| `POST /api/auth/login` | – | `{email, password}` → same as register |
| `POST /api/auth/logout-all` | user | Invalidates every token for the account |
| `GET /api/accounts/me` | user | User + `memberships: [{organization_id, organization_name, role}]` |
| `PATCH /api/accounts/me` | user | `{display_name}` |
| `POST /api/accounts/me/password` | user | `{current_password, new_password}` → fresh token |
| `GET /api/organizations?q=` | optional | `my_role` is filled in when signed in |
| `POST /api/organizations` | user | `{name, description, join_policy: open/invite}`; creator becomes officer |
| `GET /api/organizations/{id}` | optional | |
| `PATCH /api/organizations/{id}` | officer | |
| `POST /api/organizations/{id}/join` | user | Open orgs only |
| `GET /api/organizations/{id}/members` | officer | Roster includes emails |
| `POST /api/organizations/{id}/members` | officer | `{email, role}` — adds an existing account |
| `PATCH /api/organizations/{id}/members/{user_id}` | officer | `{role}` |
| `DELETE /api/organizations/{id}/members/{user_id}` | officer, or yourself | |

Try them at http://localhost:8000/docs — click **Authorize** and paste an `access_token`.

## Using auth in your feature (backend)
```python
from ..accounts.deps import CurrentUser, OptionalUser, Db, require_officer, require_post_officer, member_org_ids

@router.post("/posts", status_code=201)
def create_post(post: PostCreate, user: CurrentUser, conn: Db):
    require_officer(conn, user, post.organization_id)     # 403 if not an officer of that org
    # created_by = user.id   <- never take a user id from the request body

@router.patch("/posts/{post_id}/availability")
def update_availability(post_id: UUID, body: AvailabilityUpdate, user: CurrentUser, conn: Db):
    require_post_officer(conn, user, post_id)             # 404 if no post, 403 if not its org's officer

@router.get("/posts")
def list_posts(user: OptionalUser, conn: Db):
    orgs = member_org_ids(conn, user.id) if user else set()   # who may see members-only posts
```
- `CurrentUser` → 401 if not signed in. `OptionalUser` → `None` when signed out (401 only for a bad token).
- Writes in your route need `conn.commit()` before returning.

## Using auth in your feature (frontend)
```tsx
import { useAuth } from '../accounts/auth';
import { RequireAuth, RequireOfficer } from '../accounts/RequireAuth';

const { user, officerOrgs, isOfficerOf, isMemberOf } = useAuth();
// officerOrgs → the organizations a user can post for (use for the CreatePost org dropdown)
```
`api()` in `lib/api.ts` sends the token automatically and throws `ApiError` (`.status`, readable `.message`).
Route guards in `App.tsx`: `/dashboard` and `/posts/create` need an officer; `/account` and `/preferences` need sign-in. Guards are UX only — the API is the real check.

## Database
`database/schema.sql` adds `users.password_hash`, `users.token_version`, org `description`/`join_policy`, and timestamps.
If your Docker volume was created from the old skeleton schema, either reset it (`docker compose down -v && docker compose up -d`) or run:
```sh
docker compose exec -T db psql -U terpbites -d terpbites < database/migrations/001_accounts_auth.sql
```

## Tests
```sh
cd backend
pip install -r requirements-dev.txt
TEST_DATABASE_URL=postgresql://terpbites:localdev@localhost:5432/terpbites_test pytest
```
The test database is **wiped** each run — create a separate one (`docker compose exec db createdb -U terpbites terpbites_test`).

## Not done yet / ideas
- No email verification or password-reset email (needs an email provider).
- No login rate limiting.
