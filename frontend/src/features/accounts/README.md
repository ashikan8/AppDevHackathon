# Person 2 — Accounts

Own this frontend folder and backend/app/features/accounts. Full guide (endpoints, roles, how to use auth in your feature, migration, tests): [docs/auth.md](../../../../docs/auth.md).

Frontend interface for other features:
- `useAuth()` from `./auth` → `user`, `officerOrgs`, `isOfficerOf(orgId)`, `isMemberOf(orgId)`, `login/register/logout/refresh`.
- `<RequireAuth>` / `<RequireOfficer organizationId?>` from `./RequireAuth` for route guards (UX only; the API enforces permissions).
- `api()` in `lib/api.ts` sends the signed-in user's token automatically and throws `ApiError` with `.status` and a readable message.
- `AuthGate` (used in `App.tsx`) plays the `Splash` intro once per visit, then shows the full-screen `Login` until the user signs in; after that the requested page renders.

### Password reset email

Configure the backend environment with `RESET_SMTP_HOST`, `RESET_SMTP_PORT` (587 for STARTTLS or 465 for implicit TLS), and `RESET_SMTP_FROM` (the provider's verified sender). For authenticated SMTP, set `RESET_SMTP_USER` and `RESET_SMTP_PASSWORD`. Generate a dedicated `PASSWORD_RESET_SECRET` with `python -c "import secrets; print(secrets.token_urlsafe(48))"`. Keep these credentials in the backend environment. Use the app's HTTPS origin for `FRONTEND_ORIGIN` in deployments. Restart the API after configuring it.

The link expires after 15 minutes. A successful reset makes the link unusable and revokes existing sessions. For a multi-worker or public deployment, apply a shared rate limit to both password-reset endpoints in addition to the per-worker limits.

For local development without an email provider, run Mailpit with ports bound to `127.0.0.1`. Set `RESET_LOCAL_INBOX=true`, `RESET_SMTP_HOST=127.0.0.1`, `RESET_SMTP_PORT=1025`, and `RESET_SMTP_FROM=accounts@terpbites.test`. Keep SMTP authentication unset and use a separate reset secret as above. The developer can open the captured messages at `http://localhost:8025`. The local inbox mode requires a loopback frontend, SMTP server, and database. It is intended for a private development machine and sends no mail to real addresses.

Guest access is remembered in the current browser tab. The guest route allowlist is limited to the public feed and campus map.
