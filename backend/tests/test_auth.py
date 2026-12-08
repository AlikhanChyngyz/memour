PASSWORD = "correct horse"


def register(client, **overrides):
    body = {"username": "Alex", "email": "Alex@Example.com", "password": PASSWORD, "password_confirm": PASSWORD}
    body.update(overrides)
    return client.post("/auth/register", json=body)


def test_register_with_email_logs_in(client):
    r = register(client)
    assert r.status_code == 201
    assert r.json()["email"] == "alex@example.com"
    assert r.json()["phone"] is None
    assert client.get("/auth/me").json()["username"] == "Alex"


def test_register_with_phone_normalizes_it(client):
    r = register(client, email=None, phone="+1 (650) 253-0000")
    assert r.status_code == 201
    assert r.json()["phone"] == "+16502530000"


def test_needs_exactly_one_of_email_or_phone(client):
    assert register(client, email=None).status_code == 422
    assert register(client, phone="+16502530000").status_code == 422


def test_rejects_phone_without_country_code(client):
    assert register(client, email=None, phone="650 253 0000").status_code == 422


def test_rejects_mismatched_passwords(client):
    assert register(client, password_confirm="something else").status_code == 422


def test_rejects_short_password_and_bad_username(client):
    assert register(client, password="short", password_confirm="short").status_code == 422
    assert register(client, username="a b").status_code == 422


def test_duplicates_ignore_case(client):
    register(client)
    r = register(client, username="ALEX", email="other@example.com")
    assert r.status_code == 409
    assert r.json()["detail"]["fields"] == ["username"]
    r = register(client, username="sam", email="ALEX@example.com")
    assert r.json()["detail"]["fields"] == ["email"]


def test_login_logout(client):
    register(client)
    client.post("/auth/logout")
    assert client.get("/auth/me").status_code == 401

    assert client.post("/auth/login", json={"username": "alex", "password": "wrong"}).status_code == 401
    assert client.post("/auth/login", json={"username": "nobody", "password": PASSWORD}).status_code == 401

    r = client.post("/auth/login", json={"username": "alex", "password": PASSWORD})
    assert r.status_code == 200
    assert client.get("/auth/me").json()["username"] == "Alex"

    assert client.post("/auth/logout").status_code == 204
    assert client.get("/auth/me").status_code == 401


def test_password_is_not_stored_or_returned(client):
    r = register(client)
    assert "password" not in r.text
    assert "password_hash" not in r.json()
