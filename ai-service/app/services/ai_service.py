"""Service functions bridging read-only DB loaders and ML/analytics models."""

from typing import Any
from sqlalchemy.orm import Session

from app.config import Settings
from app.data.loaders import (
    load_available_products,
    load_customers,
    load_matches,
    load_order_items,
    load_orders,
)
from app.models.associations import compute_associations
from app.models.forecasting import predict_demand, train_demand_model
from app.models.match_impact import analyze_match_impact
from app.models.recommender import recommend_products
from app.models.segmentation import analyze_customers


def run_train_forecast(
    db: Session, settings: Settings, horizon_days: int = 7
) -> dict[str, Any]:
    """Load orders & matches and train demand forecasting model."""
    orders_df = load_orders(db)
    matches_df = load_matches(db)
    return train_demand_model(
        orders_df=orders_df,
        matches_df=matches_df,
        model_dir=settings.model_dir,
        horizon_days=horizon_days,
        tz_name=settings.timezone,
    )


def run_demand_forecast(
    db: Session,
    settings: Settings,
    days: int = 7,
    product_id: str | None = None,
) -> dict[str, Any]:
    """Load history and generate demand forecast."""
    orders_df = load_orders(db)
    order_items_df = load_order_items(db)
    matches_df = load_matches(db)
    return predict_demand(
        orders_df=orders_df,
        order_items_df=order_items_df,
        matches_df=matches_df,
        model_dir=settings.model_dir,
        days=days,
        product_id=product_id,
        tz_name=settings.timezone,
    )


def run_customer_insights(db: Session, settings: Settings) -> dict[str, Any]:
    """Load orders, items, and customers and compute segmentation insights."""
    orders_df = load_orders(db)
    order_items_df = load_order_items(db)
    customers_df = load_customers(db)
    return analyze_customers(
        orders_df=orders_df,
        order_items_df=order_items_df,
        customers_df=customers_df,
        tz_name=settings.timezone,
    )


def run_associations(
    db: Session, min_support: float = 0.05, limit: int = 20
) -> dict[str, Any]:
    """Load order items and compute product co-occurrence rules."""
    order_items_df = load_order_items(db)
    return compute_associations(
        order_items_df=order_items_df,
        min_support=min_support,
        limit=limit,
    )


def run_match_impact(db: Session, settings: Settings) -> dict[str, Any]:
    """Load orders, items, and matches and compute match-day impact."""
    orders_df = load_orders(db)
    order_items_df = load_order_items(db)
    matches_df = load_matches(db)
    return analyze_match_impact(
        orders_df=orders_df,
        order_items_df=order_items_df,
        matches_df=matches_df,
        tz_name=settings.timezone,
    )


def run_recommendations(
    db: Session, user_id: str, limit: int = 5
) -> dict[str, Any]:
    """Load orders, items, and available products and recommend items for user_id."""
    orders_df = load_orders(db)
    order_items_df = load_order_items(db)
    products_df = load_available_products(db)
    return recommend_products(
        user_id=user_id,
        orders_df=orders_df,
        order_items_df=order_items_df,
        available_products_df=products_df,
        limit=limit,
    )
