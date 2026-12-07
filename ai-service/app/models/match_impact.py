"""Match day vs non-match day order volume comparison."""

from typing import Any
import pandas as pd

from app.models.forecasting import _extract_match_dates, to_local_datetime
from app.thresholds import MIN_MATCH_DAYS, MIN_NON_MATCH_DAYS


def analyze_match_impact(
    orders_df: pd.DataFrame,
    order_items_df: pd.DataFrame,
    matches_df: pd.DataFrame,
    tz_name: str = "Africa/Casablanca",
) -> dict[str, Any]:
    """Compare order volume on match days vs non-match days without claiming causation."""
    if orders_df.empty:
        return {
            "status": "insufficient_data",
            "message": (
                "Échantillon insuffisant pour comparer les jours avec match et sans match "
                "(aucune corrélation ne peut être estimée)."
            ),
            "requirements": {
                "minMatchDays": MIN_MATCH_DAYS,
                "currentMatchDays": 0,
                "minNonMatchDays": MIN_NON_MATCH_DAYS,
                "currentNonMatchDays": 0,
            },
        }

    all_match_dates, _ = _extract_match_dates(orders_df, matches_df, tz_name)
    local_dates = to_local_datetime(orders_df["arrival_at"], tz_name).dt.date
    df = orders_df.assign(local_date=local_dates)
    df["is_match_day"] = df["local_date"].isin(all_match_dates)

    daily = df.groupby(["local_date", "is_match_day"], as_index=False).agg(orders_count=("id", "count"))

    match_daily = daily[daily["is_match_day"]]
    non_match_daily = daily[~daily["is_match_day"]]

    match_days_count = int(len(match_daily))
    non_match_days_count = int(len(non_match_daily))

    if match_days_count < MIN_MATCH_DAYS or non_match_days_count < MIN_NON_MATCH_DAYS:
        return {
            "status": "insufficient_data",
            "message": (
                "Échantillon insuffisant pour comparer les jours avec match et sans match "
                "(aucune corrélation ne peut être estimée)."
            ),
            "requirements": {
                "minMatchDays": MIN_MATCH_DAYS,
                "currentMatchDays": match_days_count,
                "minNonMatchDays": MIN_NON_MATCH_DAYS,
                "currentNonMatchDays": non_match_days_count,
            },
        }

    avg_match = float(match_daily["orders_count"].mean())
    avg_non_match = float(non_match_daily["orders_count"].mean())
    uplift = ((avg_match - avg_non_match) / avg_non_match * 100.0) if avg_non_match > 0 else 0.0

    match_order_ids = set(df.loc[df["is_match_day"], "id"])
    top_products: list[dict[str, Any]] = []
    if not order_items_df.empty and match_order_ids:
        m_items = order_items_df[
            order_items_df["order_id"].isin(match_order_ids)
            & order_items_df["product_id"].notna()
        ]
        if not m_items.empty:
            grouped = (
                m_items.groupby(["product_id", "product_name"], as_index=False)
                .agg(total_qty=("quantity", "sum"))
                .sort_values("total_qty", ascending=False)
                .head(5)
            )
            top_products = [
                {
                    "productId": str(r["product_id"]),
                    "name": str(r["product_name"]),
                    "avgPerMatchDay": round(float(r["total_qty"]) / match_days_count, 2),
                }
                for _, r in grouped.iterrows()
            ]

    return {
        "status": "ok",
        "sample": {
            "matchDays": match_days_count,
            "nonMatchDays": non_match_days_count,
        },
        "avgOrdersMatchDay": round(avg_match, 2),
        "avgOrdersNonMatchDay": round(avg_non_match, 2),
        "upliftPercent": round(uplift, 1),
        "topProductsOnMatchDays": top_products,
        "note": (
            "Corrélation observée sur l'historique disponible ; ne constitue pas une preuve de causalité."
        ),
    }
