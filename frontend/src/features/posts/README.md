# Person 1 — Feed, posts and dashboard

Own this frontend folder and backend/app/features/posts. Keep FoodPost and getPublicPosts interfaces stable for other teammates. Use Person 2's auth dependencies before enabling protected routes. Person 3 owns availability changes and dashboard availability components; Person 4 owns notification delivery. Coordinate shared files as integration coordinator.

## Frontend implementation
- Feed: responsive cards, search, location/food/dietary/type filters, now/upcoming tabs, expiration filtering and a live API read mode. Demo is the default and never silently substituted for a failed API.
- Create/edit: validated public event/leftover form with timezone-aware dates, location, food details, estimated servings and dietary notes.
- Dashboard: demo organization posts, active/upcoming/ended counts, edit/delete and Person 3's integration slot.
- Demo data is local to this browser (localStorage, with in-memory fallback). It is not authentication, a real public posting system or cross-device persistence. No reservations. Real write operations are deliberately disabled until the backend and permissions are implemented.
- API integration: getPublicPosts remains unchanged. Live feed reads GET /api/posts; protected POST/PATCH/DELETE will need the agreed authenticated client and server authorization. Map/notifications remain Person 4's work; availability/reporting remains Person 3's work.
- Run `npm install`, `npm run dev`, and `npm run build` from frontend. Try the demo feed, create/edit/delete, search/filters and narrow/mobile layout. Test live feed separately with the backend running.
