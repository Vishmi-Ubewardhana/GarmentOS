from pydantic import BaseModel
from typing import Optional
from datetime import datetime


class PredictionCreate(BaseModel):

    team: str

    department: str

    predicted_productivity: float

    confidence: Optional[float] = None

    predicted_by: str


class PredictionResponse(BaseModel):

    id: int

    team: str

    department: str

    predicted_productivity: float

    actual_productivity: Optional[float]

    confidence: Optional[float]

    model_version: str

    predicted_by: str

    created_at: datetime

    class Config:
        from_attributes = True