from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings
from .features.posts.routes import router as posts
from .features.accounts.routes import router as accounts
from .features.availability.routes import router as availability
from .features.notifications.routes import router as notifications

app = FastAPI(title="TerpBites API")
app.add_middleware(CORSMiddleware, allow_origins=[settings.frontend_origin],
                   allow_credentials=True, allow_methods=["*"], allow_headers=["*"])
for router in (posts, accounts, availability, notifications):
    app.include_router(router, prefix="/api")

@app.get("/api/health")
def health():
    return {"status": "ok"}
