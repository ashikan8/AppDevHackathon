"""Tests run against a disposable PostgreSQL database named by TEST_DATABASE_URL.
The database is wiped and rebuilt from database/schema.sql, so never point it at real data:
    TEST_DATABASE_URL=postgresql://terpbites:localdev@localhost:5432/terpbites_test pytest
"""
import os
from pathlib import Path

import psycopg
import pytest
from fastapi.testclient import TestClient

TEST_DB = os.environ.get("TEST_DATABASE_URL")
SCHEMA = Path(__file__).resolve().parents[2] / "database" / "schema.sql"


@pytest.fixture()
def client():
    if not TEST_DB:
        pytest.skip("Set TEST_DATABASE_URL to a disposable database to run API tests")
    with psycopg.connect(TEST_DB, autocommit=True) as conn:
        conn.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        conn.execute(SCHEMA.read_text())

    from app.database import get_connection
    from app.main import app

    def test_connection():
        with psycopg.connect(TEST_DB) as conn:
            yield conn

    app.dependency_overrides[get_connection] = test_connection
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()
