from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, Field, model_validator

class PostCreate(BaseModel):
    organization_id: UUID
    title: str = Field(min_length=1, max_length=160)
    description: str = ""
    food_type: str
    building: str
    room: str | None = None
    estimated_servings: int | None = Field(default=None, ge=0)
    dietary_tags: list[str] = Field(default_factory=list)
    allergen_info: str | None = None
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    post_type: Literal["leftover", "event"]
    visibility: Literal["public", "members"] = "public"
    starts_at: datetime
    expires_at: datetime

    @model_validator(mode="after")
    def validate_window(self):
        if self.starts_at.utcoffset() is None or self.expires_at.utcoffset() is None:
            raise ValueError("Timestamps must include a timezone")
        if self.expires_at <= self.starts_at:
            raise ValueError("Expiration must follow start time")
        return self

class PostRead(PostCreate):
    id: UUID
    organization_name: str
    availability: Literal["available", "low", "gone"]
    created_at: datetime
    updated_at: datetime
