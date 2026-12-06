# Four-person development plan

The main branch contains the shared starter. All four branches start from that same baseline. Person 1 is the proposed integration coordinator (change this by team agreement). Each person works on a separate laptop/Cursor checkout and owns their frontend AND backend feature folders.

| Person | Branch | Deliverables |
| --- | --- | --- |
| 1 | feature/feed-dashboard | Feed/search/filter, event & leftover posts, create/edit/delete, officer dashboard, shared public posts data service |
| 2 | feature/auth-accounts | Student login/signup/profile, organization membership/officer roles, server token validation and authorization dependency, authenticated requests (coordinate shared API helper) |
| 3 | feature/availability | Organizer availability updates, advisory student reports, expiration rules, dashboard impact estimates, availability UI |
| 4 | feature/map-notifications | Campus map of public posts, personalized opt-in alerts, preferences and notification delivery |

## Start in Cursor
Clone once, open the repository folder, open the terminal and run:
```sh
git fetch origin
git switch --track origin/feature/feed-dashboard
```
Replace the branch with yours. If the local branch already exists, use git switch with the local branch name instead. Follow README.md for backend, database and frontend startup. Use a local database and local environment variables. Do not share credentials in Git.

## Integrate early
1. Work only in your folders; build/test locally. Commit small changes with a clear message. Review git diff and git status before staging.
2. Push your branch: git push -u origin YOUR_BRANCH. Open a PR targeting main when a slice works. Ask another teammate to review.
3. Before opening or updating a PR, save your work with a commit, then run git fetch origin and git merge origin/main from your feature branch. Resolve conflicts with the file owner; never force push.
4. Person 1 coordinates shared file updates, notifies the team of contract changes, and checks the app after merges. A PR that crosses ownership boundaries should get affected owners' review.

## Integration checkpoints
- Person 1 owns the posts API and FoodPost contract. Person 4 uses getPublicPosts() from features/posts/api.ts; can use demo fixtures until the endpoint is implemented. Person 3 supplies status/expiration logic to Person 1 and exposes availability UI from their own folder.
- Person 2 owns backend features/accounts/dependencies.py: implement require_actor and require_officer before enabling protected writes in other modules. The stub fails closed. Other developers can build with mocked dependencies in tests only.
- Person 3 owns PATCH /posts/{id}/availability, POST /posts/{id}/reports and GET /organizations/{id}/analytics. Person 1 owns the remaining post endpoints; dashboard imports availability controls instead of duplicating them. Availability cannot be changed via generic edit-post.
- Person 4 owns preferences and notifications. Agree with Person 1 on the post-published integration before connecting actual delivery. Never send alerts for private, expired or gone posts.
- Person 2's auth and Person 1's persistent posts should be integrated early; then availability, map and notifications can use live data. UI can be developed in parallel using clearly labeled demo fixtures.
- Shared schema changes use unique migrations and must be reviewed by affected owners. Avoid editing the initial schema on separate branches.
- Test together: student cannot publish/update as officer; officer can create and manage their organization's public posts; availability and expiry update feed/map; opted-in alerts respect preferences. No reservations.

## Cursor starter prompt
Read AGENTS.md and docs/team-workflow.md. Verify my assigned branch and its ownership paths. Implement only my assigned deliverables, using existing shared contracts and placeholders. Do not edit another person's files or change shared contracts without asking. Test changes and summarize what remains; do not push or merge without my approval.
