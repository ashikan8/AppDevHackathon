# Person 4 — Preferences and notifications

Own this frontend folder and backend/app/features/notifications. Implement opt-in preferences, dietary tags, buildings and quiet hours. Use the verified current user from Person 2's auth interface. Coordinate actual delivery and public-post triggers with Person 1. Until configured, do not present simulated delivery as real.

## What's here
- `Preferences.tsx` (route `/preferences`, nav "Alerts") — opt-in toggle (off by default), dietary tags (presets + custom), building picker, quiet hours (campus time, may wrap midnight), and a live preview of which current posts would alert you and why not.
- `matching.ts` — client mirror of `backend/app/features/notifications/matching.py`. Change both together.

## Saving
- `GET/PATCH /api/preferences` is protected by `require_actor` (Person 2). Until auth exists the server answers 501 and this page says so, keeping a local draft in `localStorage` only.
- When Person 2 adds the auth token to the shared `lib/api.ts` helper, this page saves to the account with no further change.

## Alert rules (server is authoritative)
Alert only when: user opted in; post is public, not gone, not expired; at least one dietary tag matches (none selected = any; "vegetarian" matches "vegetarian option", "vegan" does not); building is in the list (none = anywhere); not in quiet hours.

## Integration with Person 1
After a public post is created, call `repository.alert_recipients(conn, AlertablePost(...))` from `backend/app/features/notifications/repository.py`. It returns matching user ids and sends nothing: no delivery channel (email/push) is configured yet.
