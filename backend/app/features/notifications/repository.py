"""PostgreSQL access for user_preferences (Person 4). Uses the shared schema as-is."""
from datetime import datetime, timezone
from uuid import UUID

from .matching import AlertablePost, should_alert
from .schemas import Preferences

_COLUMNS = "notifications_enabled, dietary_tags, buildings, quiet_start, quiet_end"


def _row_to_preferences(row) -> Preferences:
    enabled, tags, buildings, quiet_start, quiet_end = row
    return Preferences(
        notifications_enabled=enabled,
        dietary_tags=list(tags or []),
        buildings=list(buildings or []),
        quiet_start=quiet_start,
        quiet_end=quiet_end,
    )


def get_preferences(conn, user_id: UUID) -> Preferences:
    """Stored preferences, or the opted-out defaults when the user has none yet."""
    with conn.cursor() as cur:
        cur.execute(f"SELECT {_COLUMNS} FROM user_preferences WHERE user_id = %s", (user_id,))
        row = cur.fetchone()
    return _row_to_preferences(row) if row else Preferences()


def save_preferences(conn, user_id: UUID, prefs: Preferences) -> Preferences:
    with conn.cursor() as cur:
        cur.execute(
            f"""
            INSERT INTO user_preferences (user_id, {_COLUMNS})
            VALUES (%s, %s, %s, %s, %s, %s)
            ON CONFLICT (user_id) DO UPDATE SET
              notifications_enabled = EXCLUDED.notifications_enabled,
              dietary_tags = EXCLUDED.dietary_tags,
              buildings = EXCLUDED.buildings,
              quiet_start = EXCLUDED.quiet_start,
              quiet_end = EXCLUDED.quiet_end
            RETURNING {_COLUMNS}
            """,
            (
                user_id,
                prefs.notifications_enabled,
                prefs.dietary_tags,
                prefs.buildings,
                prefs.quiet_start,
                prefs.quiet_end,
            ),
        )
        row = cur.fetchone()
    conn.commit()
    return _row_to_preferences(row)


def alert_recipients(conn, post: AlertablePost, now: datetime | None = None) -> list[UUID]:
    """Integration hook for Person 1: call after a public post is published.

    Returns the user ids that opted in and whose preferences match. It does NOT send
    anything: no delivery channel (email/push) is configured yet, and delivery must
    not be simulated as real. Private, expired or gone posts always return [].
    """
    now = now or datetime.now(timezone.utc)
    with conn.cursor() as cur:
        cur.execute(
            f"SELECT user_id, {_COLUMNS} FROM user_preferences WHERE notifications_enabled"
        )
        rows = cur.fetchall()
    return [
        row[0] for row in rows if should_alert(_row_to_preferences(row[1:]), post, now)
    ]
