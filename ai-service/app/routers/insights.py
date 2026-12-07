"""Insights endpoints: customers, associations, match-impact."""

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.auth import verify_internal_key
from app.config import Settings, get_settings
from app.db import get_db
from app.schemas import (
    AssociationsResponse,
    CustomerInsightsResponse,
    InsufficientDataResponse,
    MatchImpactResponse,
)
from app.services.ai_service import (
    run_associations,
    run_customer_insights,
    run_match_impact,
)

router = APIRouter(
    prefix="/insights",
    tags=["insights"],
    dependencies=[Depends(verify_internal_key)],
)


@router.get(
    "/customers",
    response_model=CustomerInsightsResponse | InsufficientDataResponse,
)
def get_customer_insights(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Return customer segmentation, peak hours, favorite products, and habits."""
    return run_customer_insights(db=db, settings=settings)


@router.get(
    "/associations",
    response_model=AssociationsResponse | InsufficientDataResponse,
)
def get_associations(
    minSupport: float = Query(default=0.05, gt=0.0, le=1.0),
    limit: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    """Return product co-occurrence rules (support, confidence, lift)."""
    return run_associations(db=db, min_support=minSupport, limit=limit)


@router.get(
    "/match-impact",
    response_model=MatchImpactResponse | InsufficientDataResponse,
)
def get_match_impact(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Compare order volume on match days vs non-match days."""
    return run_match_impact(db=db, settings=settings)
