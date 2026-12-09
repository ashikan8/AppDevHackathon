# Person 1 — Live posts integration

The Figma homepage and existing CSS are preserved. Live API is the default. The shared `lib/api.ts` Fetch wrapper handles authentication, JSON and errors. The feed polls the public endpoint every 30 seconds. Use the explicitly labelled demo data selector to preview local-only sample listings; demo posting never writes to PostgreSQL.

- `GET /api/posts` returns public, non-expired, non-gone posts (including upcoming).
- `POST /api/posts` creates a post using the verified actor as creator and checks officer membership.
- `GET /api/posts/{id}` exposes active public posts, or any post to its own organization's officers.
- `PATCH /api/posts/{id}` validates the merged record; cannot change its organization or availability.
- `DELETE /api/posts/{id}` deletes a post and its dependent advisory reports atomically.
- `GET /api/organizations/{id}/posts` is officer-only and returns all organization listings.

The dashboard and post form choose among the authenticated user's officer organizations. No new schema migration required beyond the team's existing migrations. Private/members listings are not exposed to ordinary students; public is the only create-form option. Availability status updates belong to Person 3; the existing dashboard integration slot is retained. Person 4's map already uses `getPublicPosts`; notification delivery remains their responsibility. No reservations or invented analytics.

## Manual test
Start the existing Docker database and apply the accounts migration; run FastAPI and Vite. Sign in, register a test organization, create a post in Live API mode, check the public feed in another browser/account, edit it, check the feed, and delete it. Verify that a student cannot publish or edit. Try expired posts and invalid inputs. Run `npm run build` in frontend.

## Automated test
From backend, install requirements-dev.txt into your venv. Set TEST_DATABASE_URL to a **disposable** PostgreSQL database with a name ending in `_test` and run `python -m pytest app/features/posts/test_posts.py -q`. The tests reset only the disposable test database; do not use your actual database.
