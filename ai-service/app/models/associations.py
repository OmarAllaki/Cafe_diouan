"""Market basket / product co-occurrence association rules."""

from collections import Counter
from itertools import combinations
from typing import Any

import pandas as pd

from app.thresholds import MIN_ASSOCIATION_MULTI_ITEM_ORDERS


def compute_associations(
    order_items_df: pd.DataFrame,
    min_support: float = 0.05,
    limit: int = 20,
) -> dict[str, Any]:
    """Compute pairwise support, confidence, and lift from multi-item orders."""
    if order_items_df.empty:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour calculer les associations de produits.",
            "requirements": {
                "minMultiItemOrders": MIN_ASSOCIATION_MULTI_ITEM_ORDERS,
                "currentMultiItemOrders": 0,
            },
        }

    valid = order_items_df[order_items_df["product_id"].notna()].copy()
    if valid.empty:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour calculer les associations de produits.",
            "requirements": {
                "minMultiItemOrders": MIN_ASSOCIATION_MULTI_ITEM_ORDERS,
                "currentMultiItemOrders": 0,
            },
        }

    product_names: dict[str, str] = (
        valid.drop_duplicates("product_id")
        .set_index("product_id")["product_name"]
        .astype(str)
        .to_dict()
    )

    baskets = valid.groupby("order_id")["product_id"].apply(lambda s: sorted(set(s.astype(str))))
    multi_item_baskets = [b for b in baskets if len(b) >= 2]
    multi_count = len(multi_item_baskets)

    if multi_count < MIN_ASSOCIATION_MULTI_ITEM_ORDERS:
        return {
            "status": "insufficient_data",
            "message": "Historique insuffisant pour calculer les associations de produits.",
            "requirements": {
                "minMultiItemOrders": MIN_ASSOCIATION_MULTI_ITEM_ORDERS,
                "currentMultiItemOrders": multi_count,
            },
        }

    total_baskets = len(baskets)
    item_counts: Counter[str] = Counter()
    pair_counts: Counter[tuple[str, str]] = Counter()

    for basket in baskets:
        for item in basket:
            item_counts[item] += 1
        if len(basket) >= 2:
            for a, b in combinations(basket, 2):
                pair_counts[(a, b)] += 1

    rules: list[dict[str, Any]] = []
    for (a, b), ab_count in pair_counts.items():
        support = ab_count / total_baskets
        if support < min_support:
            continue

        sup_a = item_counts[a] / total_baskets
        sup_b = item_counts[b] / total_baskets

        # Directed rule a -> b
        conf_ab = ab_count / item_counts[a]
        lift_ab = conf_ab / sup_b if sup_b > 0 else 0.0
        rules.append(
            {
                "antecedent": {"productId": a, "name": product_names.get(a, a)},
                "consequent": {"productId": b, "name": product_names.get(b, b)},
                "support": round(support, 3),
                "confidence": round(conf_ab, 3),
                "lift": round(lift_ab, 3),
            }
        )

        # Directed rule b -> a
        conf_ba = ab_count / item_counts[b]
        lift_ba = conf_ba / sup_a if sup_a > 0 else 0.0
        rules.append(
            {
                "antecedent": {"productId": b, "name": product_names.get(b, b)},
                "consequent": {"productId": a, "name": product_names.get(a, a)},
                "support": round(support, 3),
                "confidence": round(conf_ba, 3),
                "lift": round(lift_ba, 3),
            }
        )

    rules.sort(key=lambda r: (r["lift"], r["confidence"], r["support"]), reverse=True)

    return {
        "status": "ok",
        "analyzedMultiItemOrders": multi_count,
        "rules": rules[:limit],
    }
