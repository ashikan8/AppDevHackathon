# Shared contracts
Use UUID strings and ISO-8601 timezone-aware timestamps; store UTC. API prefix /api. Frontend API origin comes from VITE_API_URL.
Public feed must only return public, non-expired, non-gone posts. Upcoming means starts_at > now. Members-only access is deferred until membership authorization is implemented. Never trust client-supplied user or organization IDs for authorization; derive actor from verified credentials and check officer membership on writes.
Organizer owns authoritative availability; student reports are advisory. Estimated servings are not guaranteed. No reservations or exact pickup tracking. Analytics must label estimates as estimates.
Posts: GET /posts, POST /posts, GET/PATCH/DELETE /posts/{id}, PATCH /posts/{id}/availability, GET /organizations/{id}/posts.
Accounts: email/password with Bearer JWTs; see docs/auth.md for endpoints and the CurrentUser / require_officer dependencies to use on writes.
Availability: POST /posts/{id}/reports, GET /organizations/{id}/analytics.
Notifications: GET/PATCH /preferences; send only opted-in public food alerts. Map uses public post coordinates; no student location tracking required.
Database schema is initialized on first Docker volume creation; use migrations for subsequent changes.
