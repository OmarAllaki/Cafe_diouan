"""Tests for /health, X-Internal-Key authentication, and empty DB insufficient_data."""

from unittest.mock import patch
import pandas as pd

from tests.conftest import TEST_INTERNAL_KEY

PROTECTED_ENDPOINTS = [
    ("POST", "/forecast/train"),
    ("GET", "/forecast/demand"),
    ("GET", "/insights/customers"),
    ("GET", "/insights/associations"),
    ("GET", "/insights/match-impact"),
    ("GET", "/recommendations/user-123"),
]


def test_health_connected(client):
    with patch("app.main.check_db_connection", return_value=True):
        resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "database": "connected"}


def test_health_disconnected(client):
    with patch("app.main.check_db_connection", return_value=False):
        resp = client.get("/health")
    assert resp.status_code == 503
    assert resp.json() == {"status": "error", "database": "disconnected"}


def test_internal_key_required_on_all_protected_endpoints(client):
    for method, path in PROTECTED_ENDPOINTS:
        resp_missing = client.request(method, path)
        assert resp_missing.status_code == 401, f"{method} {path} should require X-Internal-Key"

        resp_wrong = client.request(method, path, headers={"X-Internal-Key": "wrong-key"})
        assert resp_wrong.status_code == 401, f"{method} {path} should reject invalid key"


def test_empty_db_returns_insufficient_data(client):
    empty_orders = pd.DataFrame(
        columns=["id", "client_id", "status", "arrival_at", "party_size", "match_id", "created_at"]
    )
    empty_items = pd.DataFrame(
        columns=["id", "order_id", "product_id", "product_name", "category_name", "quantity"]
    )
    empty_products = pd.DataFrame(
        columns=["id", "name", "category_name", "is_available", "is_archived"]
    )
    empty_matches = pd.DataFrame(
        columns=["id", "home_team", "away_team", "competition", "kickoff_at", "status", "is_featured", "is_hidden"]
    )
    empty_customers = pd.DataFrame(
        columns=["id", "first_name", "last_name", "is_active", "created_at"]
    )

    with (
        patch("app.services.ai_service.load_orders", return_value=empty_orders),
        patch("app.services.ai_service.load_order_items", return_value=empty_items),
        patch("app.services.ai_service.load_available_products", return_value=empty_products),
        patch("app.services.ai_service.load_matches", return_value=empty_matches),
        patch("app.services.ai_service.load_customers", return_value=empty_customers),
    ):
        headers = {"X-Internal-Key": TEST_INTERNAL_KEY}
        for method, path in PROTECTED_ENDPOINTS:
            resp = client.request(method, path, headers=headers)
            assert resp.status_code == 200, f"{method} {path} failed on empty DB"
            body = resp.json()
            assert body["status"] == "insufficient_data"
            assert "message" in body
            assert "requirements" in body
