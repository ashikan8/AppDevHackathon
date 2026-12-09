"""Request/response models for notification preferences (Person 4)."""
from datetime import time
from pydantic import BaseModel, Field, field_validator, model_validator

MAX_ITEMS = 30
MAX_TAG_LENGTH = 40
MAX_BUILDING_LENGTH = 80


def _clean_list(values: list[str], max_length: int, lowercase: bool) -> list[str]:
    """Trim, drop blanks, de-duplicate case-insensitively and keep the first spelling."""
    seen: set[str] = set()
    cleaned: list[str] = []
    for raw in values:
        value = " ".join(raw.split())
        if not value:
            continue
        if len(value) > max_length:
            raise ValueError(f"Entries must be at most {max_length} characters")
        key = value.casefold()
        if key in seen:
            continue
        seen.add(key)
        cleaned.append(value.lower() if lowercase else value)
    if len(cleaned) > MAX_ITEMS:
        raise ValueError(f"At most {MAX_ITEMS} entries are allowed")
    return cleaned


def validate_quiet_hours(start: time | None, end: time | None) -> None:
    if (start is None) != (end is None):
        raise ValueError("Set both quiet_start and quiet_end, or neither")
    if start is not None and start == end:
        raise ValueError("Quiet hours must start and end at different times")


class Preferences(BaseModel):
    """A student's alert preferences. Empty lists mean 'any'."""

    notifications_enabled: bool = False
    dietary_tags: list[str] = Field(default_factory=list)
    buildings: list[str] = Field(default_factory=list)
    # Campus-local (America/New_York) wall-clock times. May wrap past midnight.
    quiet_start: time | None = None
    quiet_end: time | None = None

    @field_validator("dietary_tags")
    @classmethod
    def clean_tags(cls, value: list[str]) -> list[str]:
        return _clean_list(value, MAX_TAG_LENGTH, lowercase=True)

    @field_validator("buildings")
    @classmethod
    def clean_buildings(cls, value: list[str]) -> list[str]:
        return _clean_list(value, MAX_BUILDING_LENGTH, lowercase=False)

    @model_validator(mode="after")
    def check_quiet_hours(self):
        validate_quiet_hours(self.quiet_start, self.quiet_end)
        return self


class PreferencesUpdate(BaseModel):
    """PATCH body: only the fields sent are changed."""

    notifications_enabled: bool | None = None
    dietary_tags: list[str] | None = None
    buildings: list[str] | None = None
    quiet_start: time | None = None
    quiet_end: time | None = None

    model_config = {"extra": "forbid"}

    @model_validator(mode="after")
    def no_null_for_required(self):
        for name in ("notifications_enabled", "dietary_tags", "buildings"):
            if name in self.model_fields_set and getattr(self, name) is None:
                raise ValueError(f"{name} cannot be null")
        return self

    def apply_to(self, current: Preferences) -> Preferences:
        """Merge into current preferences and re-run full validation."""
        merged = current.model_dump()
        merged.update(self.model_dump(exclude_unset=True))
        return Preferences.model_validate(merged)
