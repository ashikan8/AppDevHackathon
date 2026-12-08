"""Tests run against a disposable PostgreSQL database named by TEST_DATABASE_URL.
The database is wiped and rebuilt from database/schema.sql + migrations, so never point it at real data:
    TEST_DATABASE_URL=postgresql://terpbites:localdev@localhost:5432/terpbites_test pytest
"""
import os
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient

TEST_DB = os.environ.get("TEST_DATABASE_URL")
DB_DIR = Path(__file__).resolve().parents[2] / "database"


@pytest.fixture()
def client(monkeypatch):
    if not TEST_DB:
        pytest.skip("Set TEST_DATABASE_URL to a disposable database to run API tests")
    with psycopg.connect(TEST_DB, autocommit=True) as conn:
        conn.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        conn.execute((DB_DIR / "schema.sql").read_text())
        for migration in sorted((DB_DIR / "migrations").glob("*.sql")):
            conn.execute(migration.read_text())

    from app.config import settings
    from app.database import get_connection
    monkeypatch.setattr(settings, "database_url", TEST_DB)  # for helpers that open their own connection
    from app.main import app

    def test_connection():
        with psycopg.connect(TEST_DB) as conn:
            yield conn

    app.dependency_overrides[get_connection] = test_connection
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
