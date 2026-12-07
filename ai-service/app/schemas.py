"""Pydantic response and request schemas matching docs/AI_API.md."""

from typing import Any, Literal
from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok", "error"]
    database: Literal["connected", "disconnected"]


class InsufficientDataResponse(BaseModel):
    status: Literal["insufficient_data"] = "insufficient_data"
    message: str
    requirements: dict[str, int | float | str]


# --- Forecast ---


class TrainRequest(BaseModel):
    horizonDays: int = Field(default=7, ge=1, le=30)


class TrainedOnInfo(BaseModel):
    ordersCount: int
    distinctDays: int
    from_: str = Field(alias="from")
    to: str

    model_config = {"populate_by_name": True}


class TrainMetrics(BaseModel):
    mae: float
    rmse: float


class TrainSuccessResponse(BaseModel):
    status: Literal["ok"] = "ok"
    modelVersion: str
    trainedOn: TrainedOnInfo
    metrics: TrainMetrics


class ForecastDay(BaseModel):
    date: str
    predictedOrders: float
    lowerBound: float
    upperBound: float
    hasFeaturedMatch: bool


class TopProductExpected(BaseModel):
    productId: str
    productName: str
    predictedQuantity: float


class PeakHourItem(BaseModel):
    hour: int
    ordersCount: int
    share: float


class ActualVsPredictedItem(BaseModel):
    date: str
    actualOrders: int
    predictedOrders: float


class DemandForecastResponse(BaseModel):
    status: Literal["ok"] = "ok"
    modelVersion: str
    days: int
    productId: str | None = None
    forecast: list[ForecastDay]
    topProductsExpected: list[TopProductExpected]
    peakHours: list[PeakHourItem] = Field(default_factory=list)
    popularProducts: list[TopProductExpected] = Field(default_factory=list)
    actualVsPredicted: list[ActualVsPredictedItem] = Field(default_factory=list)


# --- Customer Insights ---


class CustomerSegment(BaseModel):
    segment: str
    label: str
    count: int
    share: float


class PeakArrivalHour(BaseModel):
    hour: int
    share: float


class FavoriteProductInsight(BaseModel):
    productId: str
    name: str
    totalQuantity: int
    orderCount: int


class RegularCustomerInsight(BaseModel):
    userId: str
    displayName: str
    orderCount: int
    usualOrderHour: int | None
    favoriteProduct: str | None


class ConsumptionHabits(BaseModel):
    avgItemsPerOrder: float
    avgPartySize: float | None
    weekendOrderShare: float


class CustomerInsightsResponse(BaseModel):
    status: Literal["ok"] = "ok"
    totalAnalyzedCustomers: int
    segments: list[CustomerSegment]
    peakArrivalHours: list[PeakArrivalHour]
    favoriteProducts: list[FavoriteProductInsight] = Field(default_factory=list)
    regularCustomers: list[RegularCustomerInsight] = Field(default_factory=list)
    consumptionHabits: ConsumptionHabits | None = None


# --- Associations ---


class AssociationProduct(BaseModel):
    productId: str
    name: str


class AssociationRule(BaseModel):
    antecedent: AssociationProduct
    consequent: AssociationProduct
    support: float
    confidence: float
    lift: float


class AssociationsResponse(BaseModel):
    status: Literal["ok"] = "ok"
    analyzedMultiItemOrders: int
    rules: list[AssociationRule]


# --- Match Impact ---


class MatchSample(BaseModel):
    matchDays: int
    nonMatchDays: int


class MatchTopProduct(BaseModel):
    productId: str
    name: str
    avgPerMatchDay: float


class MatchImpactResponse(BaseModel):
    status: Literal["ok"] = "ok"
    sample: MatchSample
    avgOrdersMatchDay: float
    avgOrdersNonMatchDay: float
    upliftPercent: float
    topProductsOnMatchDays: list[MatchTopProduct]
    note: str = (
        "Corrélation observée sur l'historique disponible ; ne constitue pas une preuve de causalité."
    )


# --- Recommendations ---


class RecommendedItem(BaseModel):
    productId: str
    name: str
    categoryName: str
    score: float
    reason: str


class RecommendationsResponse(BaseModel):
    status: Literal["ok"] = "ok"
    strategy: Literal["cooccurrence", "popularity"]
    items: list[RecommendedItem]
