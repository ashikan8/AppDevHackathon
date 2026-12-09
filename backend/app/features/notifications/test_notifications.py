"""Run from backend/: python -m unittest app.features.notifications.test_notifications"""
import unittest
from datetime import datetime, time, timedelta, timezone
from uuid import uuid4

from pydantic import ValidationError

from . import repository
from .matching import AlertablePost, in_quiet_hours, should_alert
from .schemas import Preferences, PreferencesUpdate

NOW = datetime(2026, 12, 8, 17, 0, tzinfo=timezone.utc)  # 12:00 campus time (EST)


def post(**overrides) -> AlertablePost:
    values = dict(
        visibility="public",
        availability="available",
        expires_at=NOW + timedelta(hours=1),
        building="Iribe Center",
        dietary_tags=["Vegetarian option"],
    )
    values.update(overrides)
    return AlertablePost(**values)


ON = Preferences(notifications_enabled=True)


class MatchingTests(unittest.TestCase):
    def test_opted_out_never_alerts(self):
        self.assertFalse(should_alert(Preferences(), post(), NOW))

    def test_opted_in_with_no_filters_alerts(self):
        self.assertTrue(should_alert(ON, post(), NOW))

    def test_private_expired_and_gone_never_alert(self):
        self.assertFalse(should_alert(ON, post(visibility="members"), NOW))
        self.assertFalse(should_alert(ON, post(availability="gone"), NOW))
        self.assertFalse(should_alert(ON, post(expires_at=NOW), NOW))

    def test_low_availability_still_alerts(self):
        self.assertTrue(should_alert(ON, post(availability="low"), NOW))

    def test_dietary_filter(self):
        veg = Preferences(notifications_enabled=True, dietary_tags=["vegetarian"])
        halal = Preferences(notifications_enabled=True, dietary_tags=["halal"])
        self.assertTrue(should_alert(veg, post(), NOW))
        self.assertFalse(should_alert(halal, post(), NOW))
        # "vegan" must not match "vegetarian" by prefix.
        vegan = Preferences(notifications_enabled=True, dietary_tags=["vegan"])
        self.assertFalse(should_alert(vegan, post(), NOW))

    def test_building_filter_is_case_insensitive(self):
        prefs = Preferences(notifications_enabled=True, buildings=["iribe  center"])
        self.assertTrue(should_alert(prefs, post(), NOW))
        self.assertFalse(should_alert(prefs, post(building="McKeldin Library"), NOW))

    def test_quiet_hours_same_day_and_overnight(self):
        lunch = Preferences(notifications_enabled=True, quiet_start=time(11), quiet_end=time(13))
        self.assertTrue(in_quiet_hours(lunch, NOW))
        self.assertFalse(should_alert(lunch, post(), NOW))
        night = Preferences(notifications_enabled=True, quiet_start=time(22), quiet_end=time(7))
        self.assertFalse(in_quiet_hours(night, NOW))
        self.assertTrue(in_quiet_hours(night, NOW.replace(hour=4)))  # 23:00 campus time
        self.assertTrue(in_quiet_hours(night, NOW.replace(hour=10)))  # 05:00 campus time

    def test_naive_timestamps_rejected(self):
        with self.assertRaises(ValueError):
            should_alert(ON, post(), NOW.replace(tzinfo=None))


class SchemaTests(unittest.TestCase):
    def test_cleans_and_dedupes(self):
        prefs = Preferences(dietary_tags=[" Vegan ", "vegan", ""], buildings=["Iribe Center", "iribe center"])
        self.assertEqual(prefs.dietary_tags, ["vegan"])
        self.assertEqual(prefs.buildings, ["Iribe Center"])

    def test_quiet_hours_need_both_ends(self):
        with self.assertRaises(ValidationError):
            Preferences(quiet_start=time(22))
        with self.assertRaises(ValidationError):
            Preferences(quiet_start=time(22), quiet_end=time(22))

    def test_patch_merges_and_revalidates(self):
        current = Preferences(quiet_start=time(22), quiet_end=time(7))
        updated = PreferencesUpdate(notifications_enabled=True).apply_to(current)
        self.assertTrue(updated.notifications_enabled)
        self.assertEqual(updated.quiet_end, time(7))
        cleared = PreferencesUpdate(quiet_start=None, quiet_end=None).apply_to(current)
        self.assertIsNone(cleared.quiet_start)
        with self.assertRaises(ValidationError):
            PreferencesUpdate(quiet_start=None).apply_to(current)

    def test_patch_rejects_unknown_fields_and_nulls(self):
        with self.assertRaises(ValidationError):
            PreferencesUpdate(user_id=str(uuid4()))
        with self.assertRaises(ValidationError):
            PreferencesUpdate(buildings=None)


class FakeCursor:
    def __init__(self, rows):
        self.rows = rows

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def execute(self, sql, params=None):
        self.sql = sql

    def fetchall(self):
        return self.rows

    def fetchone(self):
        return self.rows[0] if self.rows else None


class FakeConnection:
    def __init__(self, rows):
        self.rows = rows

    def cursor(self):
        return FakeCursor(self.rows)


class RepositoryTests(unittest.TestCase):
    def test_missing_row_returns_opted_out_defaults(self):
        self.assertEqual(repository.get_preferences(FakeConnection([]), uuid4()), Preferences())

    def test_alert_recipients_filters_by_preferences(self):
        match, other = uuid4(), uuid4()
        rows = [
            (match, True, ["vegetarian"], [], None, None),
            (other, True, [], ["McKeldin Library"], None, None),
        ]
        self.assertEqual(repository.alert_recipients(FakeConnection(rows), post(), NOW), [match])
        self.assertEqual(
            repository.alert_recipients(FakeConnection(rows), post(visibility="members"), NOW), []
        )


if __name__ == "__main__":
    unittest.main()
