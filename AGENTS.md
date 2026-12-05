# TerpBites development rules (Cursor / Codex)

Read README.md, docs/team-workflow.md and docs/contracts.md before editing. Check `git status --short --branch` first. Work only on the assigned feature branch and owned paths. Never implement reservations: pickup is first come, first served.

| Branch | Owned frontend paths (under frontend/src/) | Owned backend paths (under backend/app/) |
| --- | --- | --- |
| feature/feed-dashboard | features/posts/ | features/posts/ |
| feature/auth-accounts | features/accounts/ | features/accounts/ |
| feature/availability | features/availability/ | features/availability/ |
| feature/map-notifications | features/map/, features/notifications/ | features/notifications/ |

Cross-feature imports through the documented interfaces are allowed; modifying another team's files is not. Shared files (App.tsx, main.py, styles.css, lib/api.ts, config.py, database.py, dependency manifests/lockfiles, database/schema.sql, docs/contracts.md) require coordination with the integration owner. Do not change published interface signatures silently. Each person can create uniquely named SQL migrations under database/migrations/; agree on ordering and dependencies first. Keep feature styles scoped to the feature folder.

Prefer small commits, no secrets, no force push, no direct feature commits to main. Ask before pushing or merging. Run frontend build and backend checks; explicitly report failed or skipped checks. Never substitute fake auth for real access control; deny unauthorized access server-side. Mock data is demo only. No private posts or personal locations in public feeds, maps or alerts.
