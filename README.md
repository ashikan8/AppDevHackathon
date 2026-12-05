# TerpBites
Because college students won't budge unless there's food.

A first-come, first-served UMD food discovery platform. Organizations publish public food drops and events; students discover food through the feed, map and personalized alerts. No reservations.

## Local setup
Prerequisites: Node 22+, Python 3.11+, Docker (or a local PostgreSQL instance).

From the repository root:
```sh
docker compose up -d
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload
```
On Windows use .venv\Scripts\activate instead. In another terminal:
```sh
cd frontend
npm install
cp .env.example .env
npm run dev
```
Frontend: http://localhost:5173; API docs: http://localhost:8000/docs.

## Team ownership (proposed)
- Feed/dashboard: frontend/src/features/posts and backend/app/features/posts
- Authentication/accounts: features/accounts on both sides
- Availability reports/analytics: features/availability on both sides
- Map/notifications: features/map and features/notifications

See docs/contracts.md for shared conventions. Make a feature branch per teammate; agree on contract changes before merging.

## Status
Starter skeleton only. Frontend renders mock posts independently of the API. API health check and empty public feed are implemented; feature routes are explicit 501 placeholders. Database connection configuration and initial SQL schema are included; authentication, accounts and organization permissions are implemented (see docs/auth.md); persistence for posts, maps and notifications still need implementation. Do not deploy with local database credentials. Do not publish private posts or claim verified food safety. No real campus data is included.
