"""Tests for /insights/customers, /insights/associations, and /insights/match-impact."""

from unittest.mock import patch

from tests.conftest import TEST_INTERNAL_KEY, make_synthetic_orders


def test_customer_insights_ok_and_insufficient(client):
    headers = {"X-Internal-Key": TEST_INTERNAL_KEY}

    # Below 10 customers -> insufficient_data
    orders_small, items_small, _, _, cust_small = make_synthetic_orders(
        num_days=5, orders_per_day=2, num_customers=4
    )
    with (
        patch("app.services.ai_service.load_orders", return_value=orders_small),
        patch("app.services.ai_service.load_order_items", return_value=items_small),
        patch("app.services.ai_service.load_customers", return_value=cust_small),
    ):
        resp = client.get("/insights/customers", headers=headers)
        assert resp.status_code == 200
        assert resp.json()["status"] == "insufficient_data"

    # >= 10 customers -> ok
    orders_ok, items_ok, _, _, cust_ok = make_synthetic_orders(
        num_days=15, orders_per_day=3, num_customers=12
    )
    with (
        patch("app.services.ai_service.load_orders", return_value=orders_ok),
        patch("app.services.ai_service.load_order_items", return_value=items_ok),
        patch("app.services.ai_service.load_customers", return_value=cust_ok),
    ):
        resp = client.get("/insights/customers", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["totalAnalyzedCustomers"] == 12
        assert len(data["segments"]) == 4
        assert len(data["peakArrivalHours"]) > 0
        assert len(data["favoriteProducts"]) > 0
        assert len(data["regularCustomers"]) > 0
        assert data["consumptionHabits"] is not None


def test_associations_ok_and_insufficient(client):
    headers = {"X-Internal-Key": TEST_INTERNAL_KEY}

    # Below 30 multi-item orders -> insufficient_data
    _, items_small, _, _, _ = make_synthetic_orders(num_days=5, orders_per_day=2)
    with patch("app.services.ai_service.load_order_items", return_value=items_small):
        resp = client.get("/insights/associations", headers=headers)
        assert resp.status_code == 200
        assert resp.json()["status"] == "insufficient_data"

    # >= 30 multi-item orders -> ok
    _, items_ok, _, _, _ = make_synthetic_orders(num_days=15, orders_per_day=3)
    with patch("app.services.ai_service.load_order_items", return_value=items_ok):
        resp = client.get("/insights/associations?minSupport=0.05&limit=10", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["analyzedMultiItemOrders"] >= 30
        assert len(data["rules"]) > 0
        assert "lift" in data["rules"][0]


def test_match_impact_ok_and_insufficient(client):
    headers = {"X-Internal-Key": TEST_INTERNAL_KEY}

    # Only 2 match days -> insufficient_data
    orders_small, items_small, _, matches_small, _ = make_synthetic_orders(
        num_days=15, orders_per_day=2, match_days={1, 3}
    )
    with (
        patch("app.services.ai_service.load_orders", return_value=orders_small),
        patch("app.services.ai_service.load_order_items", return_value=items_small),
        patch("app.services.ai_service.load_matches", return_value=matches_small),
    ):
        resp = client.get("/insights/match-impact", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "insufficient_data"
        assert data["requirements"]["currentMatchDays"] == 2

    # >= 5 match days and >= 10 non-match days -> ok
    orders_ok, items_ok, _, matches_ok, _ = make_synthetic_orders(
        num_days=18, orders_per_day=3, match_days={1, 4, 7, 10, 13, 16}
    )
    with (
        patch("app.services.ai_service.load_orders", return_value=orders_ok),
        patch("app.services.ai_service.load_order_items", return_value=items_ok),
        patch("app.services.ai_service.load_matches", return_value=matches_ok),
    ):
        resp = client.get("/insights/match-impact", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["status"] == "ok"
        assert data["sample"]["matchDays"] == 6
        assert data["sample"]["nonMatchDays"] == 12
        assert data["avgOrdersMatchDay"] > data["avgOrdersNonMatchDay"]
        assert data["upliftPercent"] > 0
        assert "causalité" in data["note"].lower()
