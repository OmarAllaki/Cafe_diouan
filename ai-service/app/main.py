"""Café Diouan AI microservice entrypoint."""

from fastapi import Depends, FastAPI, Response, status
from sqlalchemy.orm import Session

from app.db import check_db_connection, get_db
from app.routers import forecast, insights, recommendations
from app.schemas import HealthResponse

app = FastAPI(
    title="Café Diouan AI Service",
    version="1.0.0",
    description="Read-only ML forecasting, customer insights, and recommendations service.",
)


@app.get("/health", response_model=HealthResponse, tags=["health"])
def health_check(response: Response, db: Session = Depends(get_db)):
    """Check service and PostgreSQL connectivity (no internal key required)."""
    if check_db_connection(db):
        return {"status": "ok", "database": "connected"}
    response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE
    return {"status": "error", "database": "disconnected"}


app.include_router(forecast.router)
app.include_router(insights.router)
app.include_router(recommendations.router)
