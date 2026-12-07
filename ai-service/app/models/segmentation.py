"""Customer RF segmentation and consumption habits analysis."""

from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

import pandas as pd

from app.models.forecasting import to_local_datetime
from app.thresholds import MIN_CUSTOMERS_COUNT


def analyze_customers(
    orders_df: pd.DataFrame,
    order_items_df: pd.DataFrame,
    customers_df: pd.DataFrame,
    tz_name: str = "Africa/Casablanca",
) -> dict[str, Any]:
    """Compute RF segmentation, peak hours, favorite products, and regular customers."""
    if orders_df.empty:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour analyser les clients.",
            "requirements": {
                "minCustomers": MIN_CUSTOMERS_COUNT,
                "currentCustomers": 0,
            },
        }

    completed = orders_df[orders_df["status"] == "COMPLETED"].copy()
    if completed.empty:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour analyser les clients.",
            "requirements": {
                "minCustomers": MIN_CUSTOMERS_COUNT,
                "currentCustomers": 0,
            },
        }

    unique_customers = int(completed["client_id"].nunique())
    if unique_customers < MIN_CUSTOMERS_COUNT:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour analyser les clients.",
            "requirements": {
                "minCustomers": MIN_CUSTOMERS_COUNT,
                "currentCustomers": unique_customers,
            },
        }

    local_arr = to_local_datetime(completed["arrival_at"], tz_name)
    completed["local_dt"] = local_arr
    completed["local_hour"] = local_arr.dt.hour
    completed["is_weekend"] = local_arr.dt.dayofweek.isin([5, 6])

    now_local = datetime.now(ZoneInfo(tz_name))
    ref_dt = max(local_arr.max().to_pydatetime(), now_local)

    rf = completed.groupby("client_id", as_index=False).agg(
        frequency=("id", "count"),
        last_order=("local_dt", "max"),
    )
    rf["recency_days"] = (pd.Timestamp(ref_dt) - rf["last_order"]).dt.days.clip(lower=0)

    def _assign_segment(row: pd.Series) -> str:
        freq = int(row["frequency"])
        rec = int(row["recency_days"])
        if freq >= 5 and rec <= 14:
            return "CHAMPIONS"
        if freq >= 3 and rec <= 30:
            return "LOYAL"
        if rec > 30:
            return "AT_RISK"
        return "NEW"

    rf["segment"] = rf.apply(_assign_segment, axis=1)

    segment_labels = [
        ("CHAMPIONS", "Fidèles réguliers"),
        ("LOYAL", "Habitués"),
        ("AT_RISK", "À relancer"),
        ("NEW", "Nouveaux"),
    ]
    seg_counts = rf["segment"].value_counts().to_dict()
    segments = [
        {
            "segment": code,
            "label": label,
            "count": int(seg_counts.get(code, 0)),
            "share": round(float(seg_counts.get(code, 0)) / unique_customers, 3),
        }
        for code, label in segment_labels
    ]

    # Peak arrival hours
    hour_counts = completed["local_hour"].value_counts().sort_index()
    total_orders = len(completed)
    peak_hours = [
        {"hour": int(h), "share": round(float(cnt) / total_orders, 3)}
        for h, cnt in hour_counts.sort_values(ascending=False).head(6).items()
    ]

    # Favorite products
    valid_items = order_items_df[
        order_items_df["order_id"].isin(set(completed["id"]))
        & order_items_df["product_id"].notna()
    ]
    favorite_products: list[dict[str, Any]] = []
    if not valid_items.empty:
        fav = (
            valid_items.groupby(["product_id", "product_name"], as_index=False)
            .agg(total_qty=("quantity", "sum"), order_cnt=("order_id", "nunique"))
            .sort_values(["total_qty", "order_cnt"], ascending=False)
            .head(5)
        )
        favorite_products = [
            {
                "productId": str(r["product_id"]),
                "name": str(r["product_name"]),
                "totalQuantity": int(r["total_qty"]),
                "orderCount": int(r["order_cnt"]),
            }
            for _, r in fav.iterrows()
        ]

    # Regular customers
    name_map: dict[str, str] = {}
    if not customers_df.empty:
        for _, row in customers_df.iterrows():
            first = str(row.get("first_name") or "").strip()
            last = str(row.get("last_name") or "").strip()
            name_map[str(row["id"])] = f"{first} {last}".strip() or "Client"

    top_clients = rf.sort_values(["frequency", "recency_days"], ascending=[False, True]).head(10)
    regular_customers: list[dict[str, Any]] = []
    for _, crow in top_clients.iterrows():
        cid = str(crow["client_id"])
        c_orders = completed[completed["client_id"] == cid]
        usual_hour = int(c_orders["local_hour"].mode().iloc[0]) if not c_orders.empty else None

        fav_prod = None
        if not valid_items.empty:
            c_items = valid_items[valid_items["order_id"].isin(set(c_orders["id"]))]
            if not c_items.empty:
                fav_prod = str(
                    c_items.groupby("product_name")["quantity"].sum().sort_values(ascending=False).index[0]
                )

        regular_customers.append(
            {
                "userId": cid,
                "displayName": name_map.get(cid, f"Client {cid[:6]}"),
                "orderCount": int(crow["frequency"]),
                "usualOrderHour": usual_hour,
                "favoriteProduct": fav_prod,
            }
        )

    # Consumption habits
    avg_items = 0.0
    if not valid_items.empty:
        items_per_order = valid_items.groupby("order_id")["quantity"].sum()
        avg_items = round(float(items_per_order.mean()), 2)

    party_series = pd.to_numeric(completed["party_size"], errors="coerce").dropna()
    avg_party = round(float(party_series.mean()), 2) if not party_series.empty else None
    weekend_share = round(float(completed["is_weekend"].mean()), 3)

    return {
        "status": "ok",
        "totalAnalyzedCustomers": unique_customers,
        "segments": segments,
        "peakArrivalHours": peak_hours,
        "favoriteProducts": favorite_products,
        "regularCustomers": regular_customers,
        "consumptionHabits": {
            "avgItemsPerOrder": avg_items,
            "avgPartySize": avg_party,
            "weekendOrderShare": weekend_share,
        },
    }
