"""Demand forecasting using XGBoost / RandomForest and joblib persistence."""

from datetime import datetime, timedelta, timezone as dt_timezone
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import joblib
import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, root_mean_squared_error
from xgboost import XGBRegressor

from app.thresholds import MIN_FORECAST_DISTINCT_DAYS, MIN_FORECAST_ORDERS

FEATURE_COLUMNS = [
    "day_of_week",
    "is_weekend",
    "day_of_month",
    "has_match",
    "lag_1",
    "lag_7",
    "rolling_7d_avg",
]

MODEL_FILENAME = "demand_model.joblib"


def to_local_datetime(series: pd.Series, tz_name: str) -> pd.Series:
    """Convert a datetime-like series to the target timezone."""
    dt = pd.to_datetime(series, errors="coerce", utc=True)
    return dt.dt.tz_convert(ZoneInfo(tz_name))


def _filter_completed_orders(
    orders_df: pd.DataFrame,
    order_items_df: pd.DataFrame | None = None,
    product_id: str | None = None,
) -> pd.DataFrame:
    """Filter to COMPLETED orders (and optionally those containing product_id)."""
    if orders_df.empty:
        return orders_df.copy()

    completed = orders_df[orders_df["status"] == "COMPLETED"].copy()
    if product_id and order_items_df is not None and not order_items_df.empty:
        matching_order_ids = set(
            order_items_df.loc[order_items_df["product_id"] == product_id, "order_id"].dropna()
        )
        completed = completed[completed["id"].isin(matching_order_ids)].copy()
    elif product_id:
        return completed.iloc[0:0].copy()

    return completed


def _extract_match_dates(
    orders_df: pd.DataFrame,
    matches_df: pd.DataFrame,
    tz_name: str,
) -> tuple[set, set]:
    """Return (all_match_dates, featured_match_dates) in local timezone."""
    all_match_dates: set = set()
    featured_match_dates: set = set()

    if not matches_df.empty and "kickoff_at" in matches_df.columns:
        valid_matches = matches_df
        if "is_hidden" in valid_matches.columns:
            valid_matches = valid_matches[valid_matches["is_hidden"] == False]  # noqa: E712
        if not valid_matches.empty:
            local_kickoff = to_local_datetime(valid_matches["kickoff_at"], tz_name)
            dates = local_kickoff.dt.date
            all_match_dates.update(dates.dropna().tolist())
            if "is_featured" in valid_matches.columns:
                feat_mask = valid_matches["is_featured"] == True  # noqa: E712
                featured_match_dates.update(dates[feat_mask].dropna().tolist())

    if not orders_df.empty and "match_id" in orders_df.columns:
        matched_orders = orders_df[orders_df["match_id"].notna()]
        if not matched_orders.empty:
            local_arr = to_local_datetime(matched_orders["arrival_at"], tz_name)
            all_match_dates.update(local_arr.dt.date.dropna().tolist())

    return all_match_dates, featured_match_dates


def _build_daily_frame(
    completed_orders: pd.DataFrame,
    all_match_dates: set,
    tz_name: str,
) -> pd.DataFrame:
    """Aggregate completed orders into a continuous daily feature DataFrame."""
    local_arrival = to_local_datetime(completed_orders["arrival_at"], tz_name)
    completed_orders = completed_orders.assign(local_date=local_arrival.dt.date)

    daily_counts = (
        completed_orders.groupby("local_date", as_index=False)
        .agg(orders_count=("id", "count"))
        .sort_values("local_date")
    )

    min_date = daily_counts["local_date"].min()
    max_date = daily_counts["local_date"].max()
    full_range = pd.date_range(start=min_date, end=max_date, freq="D").date

    daily = pd.DataFrame({"local_date": full_range})
    daily = daily.merge(daily_counts, on="local_date", how="left")
    daily["orders_count"] = daily["orders_count"].fillna(0).astype(float)

    dt_index = pd.to_datetime(daily["local_date"])
    daily["day_of_week"] = dt_index.dt.dayofweek
    daily["is_weekend"] = daily["day_of_week"].isin([5, 6]).astype(int)
    daily["day_of_month"] = dt_index.dt.day
    daily["has_match"] = daily["local_date"].isin(all_match_dates).astype(int)

    global_mean = float(daily["orders_count"].mean())
    daily["lag_1"] = daily["orders_count"].shift(1).fillna(global_mean)
    daily["lag_7"] = daily["orders_count"].shift(7).fillna(global_mean)
    daily["rolling_7d_avg"] = (
        daily["orders_count"].shift(1).rolling(window=7, min_periods=1).mean().fillna(global_mean)
    )
    return daily


def _fit_regressor(X: pd.DataFrame, y: pd.Series) -> tuple[Any, float, float]:
    """Fit an XGBoost regressor (with RandomForest fallback) and return (model, mae, rmse)."""
    if len(X) >= 20:
        model: Any = XGBRegressor(
            n_estimators=80,
            max_depth=3,
            learning_rate=0.08,
            subsample=0.9,
            colsample_bytree=0.9,
            random_state=42,
            objective="reg:squarederror",
        )
    else:
        model = RandomForestRegressor(n_estimators=80, max_depth=5, random_state=42)

    model.fit(X, y)
    preds = np.clip(model.predict(X), 0.0, None)
    mae = float(mean_absolute_error(y, preds))
    rmse = float(root_mean_squared_error(y, preds))
    return model, mae, rmse


def check_forecast_thresholds(
    orders_df: pd.DataFrame,
    order_items_df: pd.DataFrame | None = None,
    product_id: str | None = None,
    tz_name: str = "Africa/Casablanca",
) -> tuple[pd.DataFrame, dict[str, Any] | None]:
    """Return (completed_orders, insufficient_data_payload_or_none)."""
    completed = _filter_completed_orders(orders_df, order_items_df, product_id)
    if completed.empty:
        return completed, {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour générer une prévision fiable.",
            "requirements": {
                "minDistinctDays": MIN_FORECAST_DISTINCT_DAYS,
                "currentDistinctDays": 0,
                "minOrders": MIN_FORECAST_ORDERS,
                "currentOrders": 0,
            },
        }

    local_dates = to_local_datetime(completed["arrival_at"], tz_name).dt.date
    distinct_days = int(local_dates.nunique())
    orders_count = int(len(completed))

    if distinct_days < MIN_FORECAST_DISTINCT_DAYS or orders_count < MIN_FORECAST_ORDERS:
        return completed, {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour générer une prévision fiable.",
            "requirements": {
                "minDistinctDays": MIN_FORECAST_DISTINCT_DAYS,
                "currentDistinctDays": distinct_days,
                "minOrders": MIN_FORECAST_ORDERS,
                "currentOrders": orders_count,
            },
        }

    return completed, None


def train_demand_model(
    orders_df: pd.DataFrame,
    matches_df: pd.DataFrame,
    model_dir: str,
    horizon_days: int = 7,
    tz_name: str = "Africa/Casablanca",
) -> dict[str, Any]:
    """Train demand forecasting model and persist artifact with joblib."""
    completed, insufficient = check_forecast_thresholds(orders_df, tz_name=tz_name)
    if insufficient is not None:
        return insufficient

    all_match_dates, _ = _extract_match_dates(completed, matches_df, tz_name)
    daily = _build_daily_frame(completed, all_match_dates, tz_name)

    X = daily[FEATURE_COLUMNS]
    y = daily["orders_count"]
    model, mae, rmse = _fit_regressor(X, y)

    version_ts = datetime.now(dt_timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    model_version = f"demand-v1-{version_ts}"

    local_dates = to_local_datetime(completed["arrival_at"], tz_name).dt.date
    distinct_days = int(local_dates.nunique())
    orders_count = int(len(completed))
    from_date = str(daily["local_date"].min())
    to_date = str(daily["local_date"].max())

    target_dir = Path(model_dir)
    target_dir.mkdir(parents=True, exist_ok=True)
    artifact = {
        "model": model,
        "model_version": model_version,
        "mae": round(mae, 3),
        "rmse": round(rmse, 3),
        "horizon_days": horizon_days,
        "trained_on": {
            "ordersCount": orders_count,
            "distinctDays": distinct_days,
            "from": from_date,
            "to": to_date,
        },
    }
    joblib.dump(artifact, target_dir / MODEL_FILENAME)

    return {
        "status": "ok",
        "modelVersion": model_version,
        "trainedOn": artifact["trained_on"],
        "metrics": {"mae": round(mae, 2), "rmse": round(rmse, 2)},
    }


def _compute_peak_hours(completed_orders: pd.DataFrame, tz_name: str) -> list[dict[str, Any]]:
    """Compute order distribution by arrival hour."""
    if completed_orders.empty:
        return []
    hours = to_local_datetime(completed_orders["arrival_at"], tz_name).dt.hour
    counts = hours.value_counts()
    total = int(counts.sum())
    if total == 0:
        return []
    top = counts.head(6)
    return [
        {
            "hour": int(hour),
            "ordersCount": int(cnt),
            "share": round(float(cnt) / total, 3),
        }
        for hour, cnt in top.items()
    ]


def _compute_popular_products(
    completed_orders: pd.DataFrame,
    order_items_df: pd.DataFrame,
    days: int,
    predicted_total_orders: float,
    top_n: int = 5,
) -> list[dict[str, Any]]:
    """Estimate expected product quantities based on historical item-per-order rates."""
    if completed_orders.empty or order_items_df.empty:
        return []

    valid_items = order_items_df[
        order_items_df["order_id"].isin(set(completed_orders["id"]))
        & order_items_df["product_id"].notna()
    ]
    if valid_items.empty:
        return []

    total_orders = max(len(completed_orders), 1)
    grouped = (
        valid_items.groupby(["product_id", "product_name"], as_index=False)
        .agg(total_qty=("quantity", "sum"))
        .sort_values("total_qty", ascending=False)
        .head(top_n)
    )

    results = []
    for _, row in grouped.iterrows():
        rate_per_order = float(row["total_qty"]) / total_orders
        expected_qty = round(rate_per_order * predicted_total_orders, 1)
        results.append(
            {
                "productId": str(row["product_id"]),
                "productName": str(row["product_name"]),
                "predictedQuantity": max(expected_qty, 0.0),
            }
        )
    return results


def predict_demand(
    orders_df: pd.DataFrame,
    order_items_df: pd.DataFrame,
    matches_df: pd.DataFrame,
    model_dir: str,
    days: int = 7,
    product_id: str | None = None,
    tz_name: str = "Africa/Casablanca",
) -> dict[str, Any]:
    """Generate demand forecast for the next N days."""
    completed, insufficient = check_forecast_thresholds(
        orders_df, order_items_df=order_items_df, product_id=product_id, tz_name=tz_name
    )
    if insufficient is not None:
        return insufficient

    all_match_dates, featured_match_dates = _extract_match_dates(completed, matches_df, tz_name)
    daily = _build_daily_frame(completed, all_match_dates, tz_name)

    artifact_path = Path(model_dir) / MODEL_FILENAME
    model = None
    model_version = f"demand-v1-{datetime.now(dt_timezone.utc).strftime('%Y%m%dT%H%M%SZ')}"
    rmse = 1.0

    if product_id is None and artifact_path.exists():
        try:
            artifact = joblib.load(artifact_path)
            model = artifact["model"]
            model_version = artifact.get("model_version", model_version)
            rmse = float(artifact.get("rmse", 1.0))
        except Exception:
            model = None

    if model is None:
        X = daily[FEATURE_COLUMNS]
        y = daily["orders_count"]
        model, _, rmse = _fit_regressor(X, y)

    # Actual vs predicted on recent historical days (up to last 14 days)
    recent_daily = daily.tail(14).copy()
    recent_preds = np.clip(model.predict(recent_daily[FEATURE_COLUMNS]), 0.0, None)
    actual_vs_predicted = [
        {
            "date": str(row["local_date"]),
            "actualOrders": int(round(row["orders_count"])),
            "predictedOrders": round(float(pred), 1),
        }
        for (_, row), pred in zip(recent_daily.iterrows(), recent_preds)
    ]

    # Iterative multi-step forecast starting from day after last historical date (or today)
    last_hist_date = daily["local_date"].max()
    today_local = datetime.now(ZoneInfo(tz_name)).date()
    start_date = max(last_hist_date + timedelta(days=1), today_local)

    history_counts = daily["orders_count"].tolist()
    margin = max(1.28 * rmse, 1.0)
    forecast_rows = []
    predicted_total = 0.0

    for step in range(days):
        target_date = start_date + timedelta(days=step)
        dow = target_date.weekday()
        is_weekend = 1 if dow in (5, 6) else 0
        dom = target_date.day
        has_match = 1 if target_date in all_match_dates else 0
        has_featured = target_date in featured_match_dates or (has_match == 1 and target_date in all_match_dates)

        lag_1 = history_counts[-1] if len(history_counts) >= 1 else float(np.mean(history_counts))
        lag_7 = history_counts[-7] if len(history_counts) >= 7 else float(np.mean(history_counts))
        rolling_7d = float(np.mean(history_counts[-7:]))

        features = pd.DataFrame(
            [
                {
                    "day_of_week": dow,
                    "is_weekend": is_weekend,
                    "day_of_month": dom,
                    "has_match": has_match,
                    "lag_1": lag_1,
                    "lag_7": lag_7,
                    "rolling_7d_avg": rolling_7d,
                }
            ]
        )
        pred = float(np.clip(model.predict(features)[0], 0.0, None))
        history_counts.append(pred)
        predicted_total += pred

        forecast_rows.append(
            {
                "date": str(target_date),
                "predictedOrders": round(pred, 1),
                "lowerBound": round(max(0.0, pred - margin), 1),
                "upperBound": round(pred + margin, 1),
                "hasFeaturedMatch": bool(has_featured),
            }
        )

    top_products = _compute_popular_products(
        completed, order_items_df, days=days, predicted_total_orders=predicted_total
    )
    peak_hours = _compute_peak_hours(completed, tz_name)

    return {
        "status": "ok",
        "modelVersion": model_version,
        "days": days,
        "productId": product_id,
        "forecast": forecast_rows,
        "topProductsExpected": top_products,
        "peakHours": peak_hours,
        "popularProducts": top_products,
        "actualVsPredicted": actual_vs_predicted,
    }
