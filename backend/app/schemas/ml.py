from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field


# =========================================================
# PRODUCTIVITY PREDICTION REQUEST
# =========================================================

class ProductivityRequest(BaseModel):
    production_date: Optional[date] = Field(default_factory=date.today)

    quarter: str
    department: str
    day: str

    team: int = Field(gt=0)

    targeted_productivity: float = Field(
        ge=0,
        le=1
    )

    smv: float = Field(gt=0)

    wip: float = Field(ge=0)

    over_time: int = Field(ge=0)

    incentive: int = Field(ge=0)

    idle_time: float = Field(ge=0)

    idle_men: int = Field(ge=0)

    no_of_style_change: int = Field(ge=0)

    no_of_workers: int = Field(gt=0)


# =========================================================
# FACTOR IMPACT
# =========================================================

class FactorImpact(BaseModel):
    name: str
    impact: float
    label: str


# =========================================================
# PRODUCTIVITY RESPONSE
# =========================================================

class ProductivityResponse(BaseModel):
    predicted_productivity: float
    confidence: Optional[float] = None

    status: str

    risk_level: str

    factors: List[FactorImpact]

    recommendations: List[str]


# =========================================================
# AI CHAT
# =========================================================

class ChatRequest(BaseModel):
    message: str

    current_input: Optional[ProductivityRequest] = None


class ChatResponse(BaseModel):
    reply: str