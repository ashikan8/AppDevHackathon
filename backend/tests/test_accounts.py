from app.features.accounts.security import create_access_token


def register(client, email="alice@umd.edu", name="Alice", password="correct-horse"):
    r = client.post("/api/auth/register", json={"email": email, "password": password, "display_name": name})
    assert r.status_code == 201, r.text
    return r.json()


def auth(token):
    return {"Authorization": f"Bearer {token}"}


def test_register_login_me(client):
    data = register(client, email="Alice@UMD.edu")
    assert data["user"]["email"] == "alice@umd.edu"
    assert "password_hash" not in data["user"]
    me = client.get("/api/accounts/me", headers=auth(data["access_token"]))
    assert me.status_code == 200 and me.json()["memberships"] == []

    login = client.post("/api/auth/login", json={"email": "alice@umd.edu", "password": "correct-horse"})
    assert login.status_code == 200
    assert client.post("/api/auth/login", json={"email": "alice@umd.edu", "password": "nope"}).status_code == 401
    assert client.post("/api/auth/login", json={"email": "ghost@umd.edu", "password": "nope"}).status_code == 401


def test_register_rules(client):
    register(client)
    dup = client.post("/api/auth/register", json={"email": "alice@umd.edu", "password": "another-pass", "display_name": "A"})
    assert dup.status_code == 409
    gmail = client.post("/api/auth/register", json={"email": "x@gmail.com", "password": "long-enough", "display_name": "X"})
    assert gmail.status_code == 400
    terpmail = client.post("/api/auth/register", json={"email": "t@terpmail.umd.edu", "password": "long-enough", "display_name": "T"})
    assert terpmail.status_code == 201
    short = client.post("/api/auth/register", json={"email": "s@umd.edu", "password": "short", "display_name": "S"})
    assert short.status_code == 422


def test_bad_tokens_rejected(client):
    assert client.get("/api/accounts/me").status_code == 401
    assert client.get("/api/accounts/me", headers=auth("garbage")).status_code == 401
    data = register(client)
    forged, _ = create_access_token(data["user"]["id"], 999)  # wrong token_version
    assert client.get("/api/accounts/me", headers=auth(forged)).status_code == 401


def test_password_change_and_logout_all(client):
    data = register(client)
    old = data["access_token"]
    bad = client.post("/api/accounts/me/password", headers=auth(old),
                      json={"current_password": "wrong", "new_password": "brand-new-pass"})
    assert bad.status_code == 400
    r = client.post("/api/accounts/me/password", headers=auth(old),
                    json={"current_password": "correct-horse", "new_password": "brand-new-pass"})
    assert r.status_code == 200
    new = r.json()["access_token"]
    assert client.get("/api/accounts/me", headers=auth(old)).status_code == 401
    assert client.get("/api/accounts/me", headers=auth(new)).status_code == 200
    assert client.post("/api/auth/login", json={"email": "alice@umd.edu", "password": "brand-new-pass"}).status_code == 200

    assert client.post("/api/auth/logout-all", headers=auth(new)).status_code == 204
    assert client.get("/api/accounts/me", headers=auth(new)).status_code == 401


def test_profile_update(client):
    t = register(client)["access_token"]
    r = client.patch("/api/accounts/me", headers=auth(t), json={"display_name": "  Al  "})
    assert r.status_code == 200 and r.json()["display_name"] == "Al"


def test_organization_permissions(client):
    alice = register(client)["access_token"]
    bob_data = register(client, email="bob@umd.edu", name="Bob")
    bob, bob_id = bob_data["access_token"], bob_data["user"]["id"]
    carol = register(client, email="carol@umd.edu", name="Carol")["access_token"]

    assert client.post("/api/organizations", json={"name": "Food Club"}).status_code == 401
    org = client.post("/api/organizations", headers=auth(alice), json={"name": "Food Club", "description": "yum"})
    assert org.status_code == 201 and org.json()["my_role"] == "officer"
    org_id = org.json()["id"]
    assert client.post("/api/organizations", headers=auth(bob), json={"name": "food club"}).status_code == 409

    # Organizations are visible to signed-in users only; my_role is per viewer.
    assert client.get("/api/organizations").status_code == 401  # directory is for signed-in users only
    assert client.get(f"/api/organizations/{org_id}").status_code == 401
    assert client.get("/api/organizations", headers=auth(bob)).json()[0]["my_role"] is None
    assert client.get(f"/api/organizations/{org_id}", headers=auth(alice)).json()["my_role"] == "officer"

    # Bob joins (open org) as a plain member and cannot do officer things.
    assert client.post(f"/api/organizations/{org_id}/join", headers=auth(bob)).json()["my_role"] == "member"
    assert client.get(f"/api/organizations/{org_id}/members", headers=auth(bob)).status_code == 403
    assert client.patch(f"/api/organizations/{org_id}", headers=auth(bob), json={"name": "Hacked"}).status_code == 403
    assert client.patch(f"/api/organizations/{org_id}/members/{bob_id}", headers=auth(bob),
                        json={"role": "officer"}).status_code == 403

    # Alice promotes Bob; Bob can now see the roster.
    r = client.patch(f"/api/organizations/{org_id}/members/{bob_id}", headers=auth(alice), json={"role": "officer"})
    assert r.status_code == 200
    assert client.get(f"/api/organizations/{org_id}/members", headers=auth(bob)).status_code == 200

    # Invite-only: Carol can't self-join, but an officer can add her by email.
    assert client.patch(f"/api/organizations/{org_id}", headers=auth(alice),
                        json={"join_policy": "invite"}).json()["join_policy"] == "invite"
    assert client.post(f"/api/organizations/{org_id}/join", headers=auth(carol)).status_code == 403
    added = client.post(f"/api/organizations/{org_id}/members", headers=auth(bob), json={"email": "carol@umd.edu"})
    assert added.status_code == 201 and len(added.json()) == 3
    assert client.post(f"/api/organizations/{org_id}/members", headers=auth(bob),
                       json={"email": "nobody@umd.edu"}).status_code == 404

    me = client.get("/api/accounts/me", headers=auth(carol)).json()
    assert me["memberships"][0]["organization_name"] == "Food Club"
    assert me["memberships"][0]["role"] == "member"


def test_last_officer_protected(client):
    a = register(client)
    alice, alice_id = a["access_token"], a["user"]["id"]
    org_id = client.post("/api/organizations", headers=auth(alice), json={"name": "Solo"}).json()["id"]
    assert client.patch(f"/api/organizations/{org_id}/members/{alice_id}", headers=auth(alice),
                        json={"role": "member"}).status_code == 409
    assert client.delete(f"/api/organizations/{org_id}/members/{alice_id}", headers=auth(alice)).status_code == 409

    b = register(client, email="bob@umd.edu", name="Bob")
    client.post(f"/api/organizations/{org_id}/join", headers=auth(b["access_token"]))
    # Members can leave on their own, but can't remove others.
    assert client.delete(f"/api/organizations/{org_id}/members/{alice_id}",
                         headers=auth(b["access_token"])).status_code == 403
    assert client.delete(f"/api/organizations/{org_id}/members/{b['user']['id']}",
                         headers=auth(b["access_token"])).status_code == 204
    assert client.get("/api/organizations/00000000-0000-0000-0000-000000000000", headers=auth(alice)).status_code == 404


def test_published_dependency_interface(client):
    """The Actor / require_actor / require_officer contract other features build on."""
    from uuid import UUID
    import pytest
    from fastapi import HTTPException
    from app.features.accounts.dependencies import Actor, require_officer, member_org_ids, require_member

    a = register(client)
    alice = Actor(user_id=UUID(a["user"]["id"]))
    bob_data = register(client, email="bob@umd.edu", name="Bob")
    bob = Actor(user_id=UUID(bob_data["user"]["id"]))
    org_id = UUID(client.post("/api/organizations", headers=auth(a["access_token"]), json={"name": "Club"}).json()["id"])
    client.post(f"/api/organizations/{org_id}/join", headers=auth(bob_data["access_token"]))

    require_officer(alice, org_id)  # no conn: opens its own connection
    with pytest.raises(HTTPException) as e:
        require_officer(bob, org_id)
    assert e.value.status_code == 403
    assert require_member(bob, org_id) == "member"
    assert member_org_ids(bob) == {org_id} and member_org_ids(None) == set()
