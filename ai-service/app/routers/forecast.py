"""Forecast endpoints: POST /forecast/train and GET /forecast/demand."""

from fastapi import APIRouter, Body, Depends, Query
from sqlalchemy.orm import Session

from app.auth import verify_internal_key
from app.config import Settings, get_settings
from app.db import get_db
from app.schemas import (
    DemandForecastResponse,
    InsufficientDataResponse,
    TrainRequest,
    TrainSuccessResponse,
)
from app.services.ai_service import run_demand_forecast, run_train_forecast

router = APIRouter(
    prefix="/forecast",
    tags=["forecast"],
    dependencies=[Depends(verify_internal_key)],
)


@router.post(
    "/train",
    response_model=TrainSuccessResponse | InsufficientDataResponse,
)
def train_forecast(
    payload: TrainRequest | None = Body(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Train demand forecasting model on historical orders and match days."""
    horizon = payload.horizonDays if payload is not None else 7
    return run_train_forecast(db=db, settings=settings, horizon_days=horizon)


@router.get(
    "/demand",
    response_model=DemandForecastResponse | InsufficientDataResponse,
)
def get_demand_forecast(
    days: int = Query(default=7, ge=1, le=30),
    productId: str | None = Query(default=None),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
):
    """Return demand forecast, peak hours, popular products, and actual vs predicted."""
    return run_demand_forecast(
        db=db, settings=settings, days=days, product_id=productId
    )
