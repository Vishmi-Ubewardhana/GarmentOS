from pydantic import BaseModel
from typing import List, Optional


# ============================================================
# PRODUCTIVITY PREDICTION REQUEST
# ============================================================

class ProductivityRequest(BaseModel):
    quarter: str
    department: str
    day: str
    team: int

    targeted_productivity: float
    smv: float
    wip: float

    over_time: int
    incentive: int

    idle_time: float
    idle_men: int

    no_of_style_change: int
    no_of_workers: float


# ============================================================
# FACTOR IMPACT
# ============================================================

class FactorImpact(BaseModel):
    name: str
    impact: float
    label: str


# ============================================================
# PRODUCTIVITY PREDICTION RESPONSE
# ============================================================

class ProductivityResponse(BaseModel):
    predicted_productivity: float
    confidence: float

    status: str
    risk_level: str

    factors: List[FactorImpact]

    recommendations: List[str]


# ============================================================
# AI CHAT
# ============================================================

class ChatRequest(BaseModel):
    message: str

    current_input: Optional[ProductivityRequest] = None


class ChatResponse(BaseModel):
    reply: str