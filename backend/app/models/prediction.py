from sqlalchemy import Column, Integer, Float, String, DateTime
from sqlalchemy.sql import func

from app.database import Base


class PredictionHistory(Base):
    __tablename__ = "prediction_history"

    id = Column(Integer, primary_key=True, index=True)

    team = Column(String(50), nullable=False)

    department = Column(String(100), nullable=False)

    predicted_productivity = Column(Float, nullable=False)

    actual_productivity = Column(Float, nullable=True)

    confidence = Column(Float, nullable=True)

    model_version = Column(String(30), default="v1")

    predicted_by = Column(String(100))

    created_at = Column(DateTime(timezone=True), server_default=func.now())