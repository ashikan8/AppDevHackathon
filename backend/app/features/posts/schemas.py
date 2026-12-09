from datetime import datetime
from typing import Literal
from uuid import UUID
from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


class PostCreate(BaseModel):
    organization_id: UUID
    title: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=1000)
    food_type: str = Field(min_length=1, max_length=80)
    building: str = Field(min_length=1, max_length=120)
    room: str | None = Field(default=None, max_length=120)
    estimated_servings: int | None = Field(default=None, ge=0, le=2147483647)
    dietary_tags: list[str] = Field(default_factory=list, max_length=30)
    allergen_info: str | None = Field(default=None, max_length=500)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)
    post_type: Literal["leftover", "event"]
    visibility: Literal["public", "members"] = "public"
    starts_at: datetime
    expires_at: datetime

    @field_validator("title", "food_type", "building", mode="before")
    @classmethod
    def trim_required(cls, value):
        return value.strip() if isinstance(value, str) else value

    @field_validator("dietary_tags")
    @classmethod
    def clean_tags(cls, values):
        if any(not v.strip() or len(v.strip()) > 80 for v in values):
            raise ValueError("Dietary tags must contain 1–80 characters")
        return list(dict.fromkeys(v.strip() for v in values))

    @model_validator(mode="after")
    def validate_window(self):
        if self.starts_at.utcoffset() is None or self.expires_at.utcoffset() is None:
            raise ValueError("Timestamps must include a timezone")
        if self.expires_at <= self.starts_at:
            raise ValueError("Expiration must follow start time")
        if (self.latitude is None) != (self.longitude is None):
            raise ValueError("Provide both coordinates or neither")
        return self


class PostUpdate(BaseModel):
    # No organization_id, created_by or availability changes through this route.
    model_config = ConfigDict(extra="forbid")
    title: str | None = None
    description: str | None = None
    food_type: str | None = None
    building: str | None = None
    room: str | None = None
    estimated_servings: int | None = None
    dietary_tags: list[str] | None = None
    allergen_info: str | None = None
    latitude: float | None = None
    longitude: float | None = None
    post_type: Literal["leftover", "event"] | None = None
    visibility: Literal["public", "members"] | None = None
    starts_at: datetime | None = None
    expires_at: datetime | None = None


class PostRead(PostCreate):
    id: UUID
    organization_name: str
    availability: Literal["available", "low", "gone"]
    created_at: datetime
    updated_at: datetime
