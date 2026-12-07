"""Product recommendation engine (co-occurrence + popularity fallback, never returns prices)."""

from collections import Counter, defaultdict
from itertools import combinations
from typing import Any

import pandas as pd

from app.thresholds import (
    MIN_RECOMMENDATION_GLOBAL_ORDERS,
    MIN_RECOMMENDATION_MULTI_ITEM_ORDERS,
)


def recommend_products(
    user_id: str,
    orders_df: pd.DataFrame,
    order_items_df: pd.DataFrame,
    available_products_df: pd.DataFrame,
    limit: int = 5,
) -> dict[str, Any]:
    """Recommend available menu products for a user without ever exposing prices."""
    global_orders_count = int(orders_df["id"].nunique()) if not orders_df.empty else 0

    if order_items_df.empty or available_products_df.empty or global_orders_count == 0:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour générer des recommandations.",
            "requirements": {
                "minGlobalOrders": MIN_RECOMMENDATION_GLOBAL_ORDERS,
                "currentGlobalOrders": global_orders_count,
                "minMultiItemOrders": MIN_RECOMMENDATION_MULTI_ITEM_ORDERS,
                "currentMultiItemOrders": 0,
            },
        }

    available_map: dict[str, dict[str, str]] = {
        str(row["id"]): {
            "name": str(row["name"]),
            "categoryName": str(row["category_name"]),
        }
        for _, row in available_products_df.iterrows()
    }

    valid_items = order_items_df[order_items_df["product_id"].notna()].copy()
    valid_items["product_id"] = valid_items["product_id"].astype(str)
    baskets = valid_items.groupby("order_id")["product_id"].apply(lambda s: sorted(set(s)))
    multi_item_count = sum(1 for b in baskets if len(b) >= 2)

    user_orders = set(orders_df.loc[orders_df["client_id"] == user_id, "id"].astype(str))
    user_items_df = valid_items[valid_items["order_id"].isin(user_orders)]
    user_has_history = len(user_orders) >= 1 and not user_items_df.empty

    # Co-occurrence mode when user has history AND enough global multi-item orders
    if user_has_history and multi_item_count >= MIN_RECOMMENDATION_MULTI_ITEM_ORDERS:
        user_product_counts = user_items_df.groupby("product_id")["quantity"].sum().to_dict()
        user_products = set(user_product_counts.keys())

        co_scores: defaultdict[str, float] = defaultdict(float)
        item_freq: Counter[str] = Counter()
        for basket in baskets:
            for item in basket:
                item_freq[item] += 1
            if len(basket) >= 2:
                for a, b in combinations(basket, 2):
                    if a in user_products and b not in user_products and b in available_map:
                        co_scores[b] += float(user_product_counts.get(a, 1))
                    if b in user_products and a not in user_products and a in available_map:
                        co_scores[a] += float(user_product_counts.get(b, 1))

        if co_scores:
            max_score = max(co_scores.values()) or 1.0
            ranked = sorted(co_scores.items(), key=lambda kv: kv[1], reverse=True)[:limit]
            return {
                "status": "ok",
                "strategy": "cooccurrence",
                "items": [
                    {
                        "productId": pid,
                        "name": available_map[pid]["name"],
                        "categoryName": available_map[pid]["categoryName"],
                        "score": round(min(score / max_score, 1.0), 3),
                        "reason": "Souvent commandé avec vos produits habituels",
                    }
                    for pid, score in ranked
                ],
            }

    # Popularity fallback
    if global_orders_count < MIN_RECOMMENDATION_GLOBAL_ORDERS:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour générer des recommandations.",
            "requirements": {
                "minGlobalOrders": MIN_RECOMMENDATION_GLOBAL_ORDERS,
                "currentGlobalOrders": global_orders_count,
                "minMultiItemOrders": MIN_RECOMMENDATION_MULTI_ITEM_ORDERS,
                "currentMultiItemOrders": multi_item_count,
            },
        }

    avail_items = valid_items[valid_items["product_id"].isin(available_map.keys())]
    if avail_items.empty:
        return {
            "status": "insufficient_data",
            "message": "Aucun produit disponible dans l'historique des commandes.",
            "requirements": {
                "minGlobalOrders": MIN_RECOMMENDATION_GLOBAL_ORDERS,
                "currentGlobalOrders": global_orders_count,
                "minMultiItemOrders": MIN_RECOMMENDATION_MULTI_ITEM_ORDERS,
                "currentMultiItemOrders": multi_item_count,
            },
        }

    pop = (
        avail_items.groupby("product_id", as_index=False)["quantity"]
        .sum()
        .sort_values("quantity", ascending=False)
        .head(limit)
    )
    max_qty = float(pop["quantity"].max()) or 1.0

    return {
        "status": "ok",
        "strategy": "popularity",
        "items": [
            {
                "productId": str(row["product_id"]),
                "name": available_map[str(row["product_id"])]["name"],
                "categoryName": available_map[str(row["product_id"])]["categoryName"],
                "score": round(float(row["quantity"]) / max_qty, 3),
                "reason": "Produit populaire auprès des clients du café",
            }
            for _, row in pop.iterrows()
        ],
    }
