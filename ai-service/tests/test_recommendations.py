"""Tests for /recommendations/{user_id}."""

from unittest.mock import patch

from tests.conftest import TEST_INTERNAL_KEY, make_synthetic_orders

FORBIDDEN_PRICE_KEYS = {"price", "unitPrice", "lineTotal", "totalAmount", "unit_price", "line_total"}


def test_recommendations_cooccurrence_popularity_and_no_prices(client):
    headers = {"X-Internal-Key": TEST_INTERNAL_KEY}
    orders_df, items_df, products_df, _, _ = make_synthetic_orders(
        num_days=12, orders_per_day=3, num_customers=10
    )

    with (
        patch("app.services.ai_service.load_orders", return_value=orders_df),
        patch("app.services.ai_service.load_order_items", return_value=items_df),
        patch("app.services.ai_service.load_available_products", return_value=products_df),
    ):
        # Existing user -> cooccurrence (or popularity if all pairs known)
        resp_existing = client.get("/recommendations/u1?limit=5", headers=headers)
        assert resp_existing.status_code == 200
        data_existing = resp_existing.json()
        assert data_existing["status"] == "ok"
        assert data_existing["strategy"] in ("cooccurrence", "popularity")
        assert len(data_existing["items"]) > 0
        for item in data_existing["items"]:
            assert FORBIDDEN_PRICE_KEYS.isdisjoint(item.keys())

        # New user with no history -> graceful popularity fallback
        resp_new = client.get("/recommendations/brand-new-user?limit=3", headers=headers)
        assert resp_new.status_code == 200
        data_new = resp_new.json()
        assert data_new["status"] == "ok"
        assert data_new["strategy"] == "popularity"
        assert len(data_new["items"]) == 3
        for item in data_new["items"]:
            assert FORBIDDEN_PRICE_KEYS.isdisjoint(item.keys())
