from uuid import UUID
from typing import Literal
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from fastapi import Depends
from app.database import get_connection

router = APIRouter(tags=["availability"])

class AvailabilityUpdate(BaseModel):
    availability: Literal["available", "low", "gone"]

@router.patch("/posts/{post_id}/availability")
def update_availability(post_id: UUID, body: AvailabilityUpdate):
    # TODO: Require organization officer.
    raise HTTPException(501, "Availability update not implemented")

@router.post("/posts/{post_id}/reports")
def report_availability(post_id: UUID, body: AvailabilityUpdate):
    raise HTTPException(501, "Reporting not implemented")

@router.get("/organizations/{organization_id}/analytics")
def analytics(organization_id: UUID):
    raise HTTPException(501, "Analytics not implemented")
