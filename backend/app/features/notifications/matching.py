"""Pure rules for deciding who gets a food alert (Person 4).

No database or network access here, so the rules are easy to test and to mirror in
the frontend preview (frontend/src/features/notifications/matching.ts).
"""
from dataclasses import dataclass, field
from datetime import datetime, time
from zoneinfo import ZoneInfo

from .schemas import Preferences

CAMPUS_TZ = ZoneInfo("America/New_York")


@dataclass(frozen=True)
class AlertablePost:
    """The subset of a post the alert rules need. Built from a posts row or PostRead."""

    visibility: str
    availability: str
    expires_at: datetime
    building: str
    dietary_tags: list[str] = field(default_factory=list)


def normalize(value: str) -> str:
    return " ".join(value.split()).casefold()


def post_is_alertable(post: AlertablePost, now: datetime) -> bool:
    """Only public, not-gone, not-expired posts may ever trigger an alert."""
    if now.utcoffset() is None or post.expires_at.utcoffset() is None:
        raise ValueError("Timestamps must be timezone-aware")
    return (
        post.visibility == "public"
        and post.availability != "gone"
        and post.expires_at > now
    )


def in_quiet_hours(prefs: Preferences, now: datetime) -> bool:
    """True when campus-local `now` falls in [quiet_start, quiet_end), wrapping midnight."""
    if prefs.quiet_start is None or prefs.quiet_end is None:
        return False
    local: time = now.astimezone(CAMPUS_TZ).time().replace(tzinfo=None)
    start, end = prefs.quiet_start, prefs.quiet_end
    if start < end:
        return start <= local < end
    return local >= start or local < end


def dietary_match(prefs: Preferences, post: AlertablePost) -> bool:
    """No dietary tags = any food. Otherwise at least one tag must appear on the post.

    A post tag matches when it equals the preference or contains it as a word sequence,
    so the preference "vegetarian" matches the post tag "vegetarian option".
    """
    if not prefs.dietary_tags:
        return True
    post_tags = [normalize(tag) for tag in post.dietary_tags]
    for wanted in (normalize(tag) for tag in prefs.dietary_tags):
        for tag in post_tags:
            if tag == wanted or f" {wanted} " in f" {tag} ":
                return True
    return False


def building_match(prefs: Preferences, post: AlertablePost) -> bool:
    if not prefs.buildings:
        return True
    return normalize(post.building) in {normalize(b) for b in prefs.buildings}


def should_alert(prefs: Preferences, post: AlertablePost, now: datetime) -> bool:
    """Opted in, post is public and live, filters match, and not in quiet hours."""
    return (
        prefs.notifications_enabled
        and post_is_alertable(post, now)
        and dietary_match(prefs, post)
        and building_match(prefs, post)
        and not in_quiet_hours(prefs, now)
    )
