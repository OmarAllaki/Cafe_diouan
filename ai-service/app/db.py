"""Read-only SQLAlchemy database engine and session management."""

from collections.abc import Generator
import logging

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.config import get_settings

logger = logging.getLogger(__name__)


def _normalize_database_url(url: str) -> str:
    """Ensure PostgreSQL URLs use the psycopg3 driver."""
    if url.startswith("postgres://"):
        return "postgresql+psycopg://" + url[len("postgres://") :]
    if url.startswith("postgresql://"):
        return "postgresql+psycopg://" + url[len("postgresql://") :]
    return url


def create_readonly_engine(database_url: str) -> Engine:
    """Create a read-only SQLAlchemy engine."""
    normalized = _normalize_database_url(database_url)
    connect_args: dict = {}
    execution_options: dict = {}

    if normalized.startswith("postgresql+psycopg://"):
        connect_args = {"options": "-c default_transaction_read_only=on"}
        execution_options = {"isolation_level": "AUTOCOMMIT"}

    return create_engine(
        normalized,
        pool_pre_ping=True,
        connect_args=connect_args,
        execution_options=execution_options,
    )


_engine: Engine | None = None
_SessionLocal: sessionmaker[Session] | None = None


def get_engine() -> Engine:
    """Return singleton SQLAlchemy engine."""
    global _engine, _SessionLocal
    if _engine is None:
        settings = get_settings()
        _engine = create_readonly_engine(settings.database_url)
        _SessionLocal = sessionmaker(bind=_engine, autocommit=False, autoflush=False)
    return _engine


def reset_engine() -> None:
    """Reset cached engine (used in tests)."""
    global _engine, _SessionLocal
    if _engine is not None:
        _engine.dispose()
    _engine = None
    _SessionLocal = None


def get_db() -> Generator[Session, None, None]:
    """Yield a read-only SQLAlchemy session."""
    get_engine()
    assert _SessionLocal is not None
    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()


def check_db_connection(db: Session | None = None) -> bool:
    """Check whether PostgreSQL is reachable."""
    try:
        if db is not None:
            db.execute(text("SELECT 1"))
            return True
        engine = get_engine()
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception as exc:
        logger.warning("Database health check failed: %s", exc)
        return False
