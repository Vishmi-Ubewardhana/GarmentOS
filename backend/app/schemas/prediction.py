from pydantic import BaseModel
from typing import Optional, List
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
    actual_productivity: Optional[float] = None
    confidence: Optional[float] = None
    model_version: str
    predicted_by: str
    created_at: datetime

    class Config:
        from_attributes = True

class PredictionDashboard(BaseModel):
    total_predictions: int
    avg_predicted: float
    avg_actual: float
    mae: float
    high_risk_count: int

class TrendPoint(BaseModel):
    date: str
    predicted: float
    actual: Optional[float] = None

class TeamComparison(BaseModel):
    team: str
    avg_predicted: float
    avg_actual: Optional[float] = None
    prediction_count: int

class ModelAccuracy(BaseModel):
    mae: float
    rmse: float
    sample_size: int
    status: str