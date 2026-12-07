"""Tests for /forecast/train and /forecast/demand."""

from pathlib import Path
from unittest.mock import patch

from tests.conftest import TEST_INTERNAL_KEY, make_synthetic_orders


def test_forecast_insufficient_data_below_threshold(client):
    orders_df, items_df, _, matches_df, _ = make_synthetic_orders(num_days=5, orders_per_day=2)
    headers = {"X-Internal-Key": TEST_INTERNAL_KEY}

    with (
        patch("app.services.ai_service.load_orders", return_value=orders_df),
        patch("app.services.ai_service.load_order_items", return_value=items_df),
        patch("app.services.ai_service.load_matches", return_value=matches_df),
    ):
        train_resp = client.post("/forecast/train", headers=headers)
        demand_resp = client.get("/forecast/demand?days=7", headers=headers)

    assert train_resp.status_code == 200
    assert train_resp.json()["status"] == "insufficient_data"
    assert train_resp.json()["requirements"]["currentDistinctDays"] == 5
    assert train_resp.json()["requirements"]["minDistinctDays"] == 14

    assert demand_resp.status_code == 200
    assert demand_resp.json()["status"] == "insufficient_data"


def test_forecast_train_and_predict_with_synthetic_data(client, test_settings):
    orders_df, items_df, _, matches_df, _ = make_synthetic_orders(
        num_days=22, orders_per_day=3, match_days={2, 6, 10, 14, 18}
    )
    headers = {"X-Internal-Key": TEST_INTERNAL_KEY}

    with (
        patch("app.services.ai_service.load_orders", return_value=orders_df),
        patch("app.services.ai_service.load_order_items", return_value=items_df),
        patch("app.services.ai_service.load_matches", return_value=matches_df),
    ):
        train_resp = client.post("/forecast/train", json={"horizonDays": 7}, headers=headers)
        assert train_resp.status_code == 200
        train_data = train_resp.json()
        assert train_data["status"] == "ok"
        assert train_data["trainedOn"]["distinctDays"] == 22
        assert train_data["trainedOn"]["ordersCount"] >= 66
        assert "mae" in train_data["metrics"]
        assert "rmse" in train_data["metrics"]
        assert (Path(test_settings.model_dir) / "demand_model.joblib").exists()

        demand_resp = client.get("/forecast/demand?days=7", headers=headers)
        assert demand_resp.status_code == 200
        demand_data = demand_resp.json()
        assert demand_data["status"] == "ok"
        assert demand_data["days"] == 7
        assert len(demand_data["forecast"]) == 7
        assert len(demand_data["topProductsExpected"]) > 0
        assert len(demand_data["peakHours"]) > 0
        assert len(demand_data["actualVsPredicted"]) > 0
