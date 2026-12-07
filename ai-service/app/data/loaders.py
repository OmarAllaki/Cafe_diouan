"""Read-only SQL queries converting PostgreSQL tables into pandas DataFrames.

Never selects price columns (price, unit_price, line_total, total_amount).
Gracefully returns empty DataFrames if tables are empty or DB is unavailable.
"""

import logging
from dataclasses import dataclass
import pandas as pd
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

logger = logging.getLogger(__name__)

VALID_ORDER_STATUSES = ("ACCEPTED", "PREPARING", "READY", "COMPLETED")


@dataclass
class CafeDataset:
    """In-memory bundle of DataFrames used by ML models and analytics."""

    orders: pd.DataFrame
    order_items: pd.DataFrame
    products: pd.DataFrame
    matches: pd.DataFrame
    customers: pd.DataFrame


def _safe_read_sql(db: Session, query: str, columns: list[str]) -> pd.DataFrame:
    """Execute a read-only SQL query and return a DataFrame, or empty on error."""
    try:
        result = db.execute(text(query))
        rows = result.fetchall()
        if not rows:
            return pd.DataFrame(columns=columns)
        return pd.DataFrame(rows, columns=list(result.keys()))
    except SQLAlchemyError as exc:
        logger.warning("SQL query failed (returning empty DataFrame): %s", exc)
        return pd.DataFrame(columns=columns)


def load_orders(db: Session) -> pd.DataFrame:
    """Load non-cancelled/non-refused orders."""
    cols = [
        "id",
        "client_id",
        "status",
        "arrival_at",
        "party_size",
        "match_id",
        "created_at",
    ]
    query = """
        SELECT
            id::text AS id,
            client_id::text AS client_id,
            status::text AS status,
            arrival_at,
            party_size,
            match_id::text AS match_id,
            created_at
        FROM orders
        WHERE status IN ('ACCEPTED', 'PREPARING', 'READY', 'COMPLETED')
        ORDER BY arrival_at ASC
    """
    return _safe_read_sql(db, query, cols)


def load_order_items(db: Session) -> pd.DataFrame:
    """Load order items for valid orders (no price columns)."""
    cols = [
        "id",
        "order_id",
        "product_id",
        "product_name",
        "category_name",
        "quantity",
    ]
    query = """
        SELECT
            oi.id::text AS id,
            oi.order_id::text AS order_id,
            oi.product_id::text AS product_id,
            oi.product_name,
            oi.category_name,
            oi.quantity
        FROM order_items oi
        INNER JOIN orders o ON o.id = oi.order_id
        WHERE o.status IN ('ACCEPTED', 'PREPARING', 'READY', 'COMPLETED')
    """
    return _safe_read_sql(db, query, cols)


def load_available_products(db: Session) -> pd.DataFrame:
    """Load available, non-archived products in active categories (no price)."""
    cols = ["id", "name", "category_name", "is_available", "is_archived"]
    query = """
        SELECT
            p.id::text AS id,
            p.name,
            c.name AS category_name,
            p.is_available,
            p.is_archived
        FROM products p
        INNER JOIN categories c ON c.id = p.category_id
        WHERE p.is_available = TRUE
          AND p.is_archived = FALSE
          AND c.is_active = TRUE
        ORDER BY p.sort_order ASC, p.name ASC
    """
    return _safe_read_sql(db, query, cols)


def load_matches(db: Session) -> pd.DataFrame:
    """Load non-hidden matches."""
    cols = [
        "id",
        "home_team",
        "away_team",
        "competition",
        "kickoff_at",
        "status",
        "is_featured",
        "is_hidden",
    ]
    query = """
        SELECT
            id::text AS id,
            home_team,
            away_team,
            competition,
            kickoff_at,
            status::text AS status,
            is_featured,
            is_hidden
        FROM matches
        WHERE is_hidden = FALSE
        ORDER BY kickoff_at ASC
    """
    return _safe_read_sql(db, query, cols)


def load_customers(db: Session) -> pd.DataFrame:
    """Load client users."""
    cols = ["id", "first_name", "last_name", "is_active", "created_at"]
    query = """
        SELECT
            u.id::text AS id,
            u.first_name,
            u.last_name,
            u.is_active,
            u.created_at
        FROM users u
        INNER JOIN roles r ON r.id = u.role_id
        WHERE r.name = 'CLIENT'
    """
    return _safe_read_sql(db, query, cols)


def load_dataset(db: Session) -> CafeDataset:
    """Load all relevant read-only tables into a CafeDataset."""
    return CafeDataset(
        orders=load_orders(db),
        order_items=load_order_items(db),
        products=load_available_products(db),
        matches=load_matches(db),
        customers=load_customers(db),
    )
