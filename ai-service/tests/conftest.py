"""Pytest fixtures and synthetic DataFrame helpers for ai-service tests."""

from datetime import datetime, timedelta, timezone
from pathlib import Path
import sys

import pandas as pd
import pytest
from fastapi.testclient import TestClient

AI_SERVICE_ROOT = Path(__file__).resolve().parent.parent
if str(AI_SERVICE_ROOT) not in sys.path:
    sys.path.insert(0, str(AI_SERVICE_ROOT))

from app.config import Settings, get_settings  # noqa: E402
from app.db import get_db  # noqa: E402
from app.main import app  # noqa: E402

TEST_INTERNAL_KEY = "test-secret-internal-key"


class DummySession:
    """Minimal dummy SQLAlchemy session for unit tests without PostgreSQL."""

    def execute(self, *_args, **_kwargs):
        raise RuntimeError("DB not mocked for raw SQL")

    def close(self):
        pass


@pytest.fixture
def test_settings(tmp_path: Path) -> Settings:
    return Settings(
        env="test",
        database_url="postgresql+psycopg://user:pass@localhost:5432/test_db",
        internal_api_key=TEST_INTERNAL_KEY,
        model_dir=str(tmp_path / "models_store"),
        timezone="Africa/Casablanca",
    )


@pytest.fixture
def client(test_settings: Settings):
    app.dependency_overrides[get_settings] = lambda: test_settings
    app.dependency_overrides[get_db] = lambda: DummySession()
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def make_synthetic_orders(
    num_days: int = 20,
    orders_per_day: int = 3,
    num_customers: int = 12,
    match_days: set[int] | None = None,
) -> tuple[pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame, pd.DataFrame]:
    """Generate synthetic orders, order_items, products, matches, and customers DataFrames."""
    base_dt = datetime(2026, 11, 1, 18, 0, tzinfo=timezone.utc)
    match_days = match_days or set()

    products_df = pd.DataFrame(
        [
            {"id": "p1", "name": "Thé marocain", "category_name": "Boissons chaudes", "is_available": True, "is_archived": False},
            {"id": "p2", "name": "Café noir", "category_name": "Boissons chaudes", "is_available": True, "is_archived": False},
            {"id": "p3", "name": "Eau minérale", "category_name": "Boissons froides", "is_available": True, "is_archived": False},
            {"id": "p4", "name": "Msemen", "category_name": "Pâtisseries", "is_available": True, "is_archived": False},
        ]
    )

    customers_df = pd.DataFrame(
        [
            {
                "id": f"u{i}",
                "first_name": f"Client{i}",
                "last_name": "Diouan",
                "is_active": True,
                "created_at": base_dt - timedelta(days=30),
            }
            for i in range(1, num_customers + 1)
        ]
    )

    matches_rows = []
    for d in sorted(match_days):
        matches_rows.append(
            {
                "id": f"m{d}",
                "home_team": "FAR Rabat",
                "away_team": "Wydad AC",
                "competition": "Botola Pro",
                "kickoff_at": base_dt + timedelta(days=d, hours=1),
                "status": "FINISHED",
                "is_featured": True,
                "is_hidden": False,
            }
        )
    matches_df = pd.DataFrame(
        matches_rows,
        columns=["id", "home_team", "away_team", "competition", "kickoff_at", "status", "is_featured", "is_hidden"],
    )

    order_rows = []
    item_rows = []
    order_idx = 0
    for day in range(num_days):
        extra = 2 if day in match_days else 0
        for j in range(orders_per_day + extra):
            order_idx += 1
            oid = f"o{order_idx}"
            uid = f"u{((order_idx - 1) % num_customers) + 1}"
            arr = base_dt + timedelta(days=day, hours=(j % 4))
            order_rows.append(
                {
                    "id": oid,
                    "client_id": uid,
                    "status": "COMPLETED",
                    "arrival_at": arr,
                    "party_size": 2,
                    "match_id": f"m{day}" if day in match_days else None,
                    "created_at": arr - timedelta(hours=1),
                }
            )
            # Multi-item basket
            item_rows.append(
                {
                    "id": f"oi-{order_idx}-1",
                    "order_id": oid,
                    "product_id": "p2" if order_idx % 2 == 0 else "p1",
                    "product_name": "Café noir" if order_idx % 2 == 0 else "Thé marocain",
                    "category_name": "Boissons chaudes",
                    "quantity": 1,
                }
            )
            item_rows.append(
                {
                    "id": f"oi-{order_idx}-2",
                    "order_id": oid,
                    "product_id": "p3" if order_idx % 2 == 0 else "p4",
                    "product_name": "Eau minérale" if order_idx % 2 == 0 else "Msemen",
                    "category_name": "Boissons froides" if order_idx % 2 == 0 else "Pâtisseries",
                    "quantity": 2 if day in match_days else 1,
                }
            )

    orders_df = pd.DataFrame(order_rows)
    order_items_df = pd.DataFrame(item_rows)
    return orders_df, order_items_df, products_df, matches_df, customers_df
