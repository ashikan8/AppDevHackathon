# Person 2 — Accounts

Own this frontend folder and backend/app/features/accounts. Full guide (endpoints, roles, how to use auth in your feature, migration, tests): [docs/auth.md](../../../../docs/auth.md).

Frontend interface for other features:
- `useAuth()` from `./auth` → `user`, `officerOrgs`, `isOfficerOf(orgId)`, `isMemberOf(orgId)`, `login/register/logout/refresh`.
- `<RequireAuth>` / `<RequireOfficer organizationId?>` from `./RequireAuth` for route guards (UX only; the API enforces permissions).
- `api()` in `lib/api.ts` sends the signed-in user's token automatically and throws `ApiError` with `.status` and a readable message.
- `AuthGate` (used in `App.tsx`) plays the `Splash` intro once per visit, then shows the full-screen `Login` until the user signs in; after that the requested page renders.
