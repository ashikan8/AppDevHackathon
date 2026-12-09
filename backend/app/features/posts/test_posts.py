"""Run against a disposable database ending in _test, never your actual data."""
import os
from datetime import datetime, timedelta, timezone
from pathlib import Path
from urllib.parse import urlsplit

import psycopg
import pytest
from fastapi.testclient import TestClient


@pytest.fixture
def client(monkeypatch):
    url = os.environ.get("TEST_DATABASE_URL")
    if not url:
        pytest.skip("Set TEST_DATABASE_URL to a disposable PostgreSQL database")
    if not urlsplit(url).path.endswith("_test"):
        pytest.fail("Refusing to reset a database not ending in _test")
    db_dir = Path(__file__).resolve().parents[4] / "database"
    with psycopg.connect(url, autocommit=True) as conn:
        conn.execute("DROP SCHEMA public CASCADE; CREATE SCHEMA public;")
        conn.execute((db_dir / "schema.sql").read_text())
        for migration in sorted((db_dir / "migrations").glob("*.sql")):
            conn.execute(migration.read_text())
    from app.config import settings
    from app.database import get_connection
    from app.main import app
    monkeypatch.setattr(settings, "database_url", url)
    def connection():
        with psycopg.connect(url) as conn:
            yield conn
    app.dependency_overrides[get_connection] = connection
    try:
        with TestClient(app) as c:
            yield c
    finally:
        app.dependency_overrides.pop(get_connection, None)


def register(client, email):
    r = client.post('/api/auth/register', json={'email': email, 'display_name': 'Test user', 'password': 'test-only-password-123'})
    assert r.status_code == 201, r.text
    return {'Authorization': 'Bearer ' + r.json()['access_token']}


def test_crud_and_permissions(client):
    officer = register(client, 'officer@umd.edu')
    student = register(client, 'student@umd.edu')
    other = register(client, 'other@umd.edu')
    org = client.post('/api/organizations', headers=officer, json={'name': 'Test Food Club'})
    assert org.status_code == 201, org.text
    org_id = org.json()['id']
    assert client.post(f'/api/organizations/{org_id}/join', headers=student).status_code == 200
    assert client.post('/api/organizations', headers=other, json={'name': 'Other Club'}).status_code == 201
    now = datetime.now(timezone.utc)
    body = dict(organization_id=org_id, title='Pizza', description='Leftovers', food_type='Pizza', building='Iribe Center', estimated_servings=20, dietary_tags=['Vegetarian option'], post_type='leftover', starts_at=now.isoformat(), expires_at=(now+timedelta(hours=1)).isoformat())
    assert client.post('/api/posts', json=body).status_code == 401
    assert client.post('/api/posts', headers=student, json=body).status_code == 403
    assert client.post('/api/posts', headers=officer, json={**body, 'estimated_servings': -1}).status_code == 422
    assert client.post('/api/posts', headers=officer, json={**body, 'expires_at': body['starts_at']}).status_code == 422
    result = client.post('/api/posts', headers=officer, json=body)
    assert result.status_code == 201, result.text
    post_id = result.json()['id']
    path = '/api/posts/' + post_id
    assert client.get('/api/posts', headers=student).json()[0]['id'] == post_id
    assert client.get(path).json()['organization_name'] == 'Test Food Club'
    assert client.get(f'/api/organizations/{org_id}/posts', headers=student).status_code == 403
    assert client.patch(path, headers=other, json={'title':'Unauthorized'}).status_code == 403
    assert client.delete(path, headers=student).status_code == 403
    assert client.patch(path, headers=officer, json={'availability':'gone'}).status_code == 422
    assert client.patch(path, headers=officer, json={'organization_id':org_id}).status_code == 422
    assert client.patch(path, headers=officer, json={'starts_at':body['expires_at']}).status_code == 422
    result = client.patch(path, headers=officer, json={'estimated_servings':15})
    assert result.status_code == 200, result.text
    assert client.get(path, headers=student).json()['estimated_servings'] == 15
    assert client.patch(path, headers=officer, json={'visibility':'members'}).status_code == 200
    assert client.get('/api/posts').json() == []
    assert client.get(path, headers=student).status_code == 404
    assert client.get(path, headers=officer).status_code == 200
    assert client.get(f'/api/organizations/{org_id}/posts', headers=officer).json()[0]['id'] == post_id
    assert client.delete(path, headers=officer).status_code == 204
    assert client.get(path).status_code == 404


def test_expiry_and_gone_filtered(client):
    officer = register(client, 'officer@umd.edu')
    org_id = client.post('/api/organizations', headers=officer, json={'name':'Test Club'}).json()['id']
    now = datetime.now(timezone.utc)
    body = dict(organization_id=org_id, title='Snacks', food_type='Snacks', building='Stamp Student Union', post_type='event', starts_at=now.isoformat(), expires_at=(now+timedelta(hours=1)).isoformat())
    ids = []
    for _ in range(3):
        result = client.post('/api/posts', headers=officer, json=body)
        assert result.status_code == 201, result.text
        ids.append(result.json()['id'])
    with psycopg.connect(os.environ['TEST_DATABASE_URL']) as conn:
        conn.execute("UPDATE posts SET availability='gone' WHERE id=%s", (ids[0],))
        conn.execute("UPDATE posts SET starts_at=now()-interval '2 hours', expires_at=now()-interval '1 hour' WHERE id=%s", (ids[1],))
    assert [p['id'] for p in client.get('/api/posts').json()] == [ids[2]]
    assert len(client.get(f'/api/organizations/{org_id}/posts', headers=officer).json()) == 3
