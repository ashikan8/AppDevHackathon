from fastapi import APIRouter, HTTPException
router = APIRouter(tags=["notifications"])

@router.get("/preferences")
def preferences():
    raise HTTPException(501, "Preferences not implemented")

@router.patch("/preferences")
def update_preferences():
    raise HTTPException(501, "Preferences not implemented")
