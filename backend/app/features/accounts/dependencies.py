"""Shared authorization boundary. Person 2 implements verified authentication."""
from dataclasses import dataclass
from uuid import UUID
from fastapi import HTTPException

@dataclass(frozen=True)
class Actor:
    user_id: UUID

def require_actor() -> Actor:
    """Use Depends(require_actor) in protected routes. Fail closed until implemented."""
    raise HTTPException(status_code=501, detail="Authentication not implemented")

def require_officer(actor: Actor, organization_id: UUID) -> None:
    """Verify server-side officer membership; never accept a client role as proof."""
    raise HTTPException(status_code=501, detail="Organization authorization not implemented")
