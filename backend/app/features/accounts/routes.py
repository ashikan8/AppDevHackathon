from fastapi import APIRouter, HTTPException
router = APIRouter(tags=["accounts"])

@router.get("/accounts/me")
def current_user():
    # TODO: Validate token and retrieve user and memberships.
    raise HTTPException(501, "Authentication not implemented")
