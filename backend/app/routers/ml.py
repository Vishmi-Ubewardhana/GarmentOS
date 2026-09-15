from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import Dict, Any

from app.database import get_db
from app.schemas.ml import (
    ProductivityRequest,
    ProductivityResponse,
    FactorImpact,
    ChatRequest,
    ChatResponse,
)
from app.services.predictor import ProductivityPredictor
from app.services.realtime_aggregator import RealtimeAggregator
from app.models.prediction import PredictionHistory


router = APIRouter()


# =========================================================
# PRODUCTIVITY PREDICTION (MANUAL)
# =========================================================

@router.post(
    "/productivity/predict",
    response_model=ProductivityResponse
)
def predict_productivity(
    data: ProductivityRequest,
    db: Session = Depends(get_db)
):
    try:
        raw_prediction = ProductivityPredictor.predict(data)
        prediction = round(raw_prediction, 4)

        if prediction >= 0.90:
            status_str = "Excellent"
            risk = "Low"
        elif prediction >= 0.80:
            status_str = "Good"
            risk = "Low"
        elif prediction >= 0.70:
            status_str = "Average"
            risk = "Medium"
        else:
            status_str = "Poor"
            risk = "High"

        factors = ProductivityPredictor.explain(data)
        recommendations = ProductivityPredictor.generate_recommendations(data, prediction)
        confidence = ProductivityPredictor.get_confidence(db, data)

        return ProductivityResponse(
            predicted_productivity=prediction,
            confidence=confidence,
            status=status_str,
            risk_level=risk,
            factors=factors,
            recommendations=recommendations,
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )


# =========================================================
# REALTIME LINE TELEMETRY & PREDICTION
# =========================================================

@router.get("/productivity/line-telemetry/{line_id}")
def get_line_telemetry_data(
    line_id: int,
    db: Session = Depends(get_db)
):
    try:
        req_data, metadata = RealtimeAggregator.get_line_telemetry(db, line_id)
        return {
            "telemetry": req_data.model_dump(),
            "metadata": metadata
        }
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to fetch line telemetry: {str(e)}"
        )


@router.post(
    "/productivity/predict-realtime/{line_id}",
    response_model=ProductivityResponse
)
def predict_productivity_realtime(
    line_id: int,
    db: Session = Depends(get_db)
):
    try:
        # 1. Fetch real-time feature vector from database
        data, metadata = RealtimeAggregator.get_line_telemetry(db, line_id)

        # 2. Run model prediction
        raw_prediction = ProductivityPredictor.predict(data)
        prediction = round(raw_prediction, 4)

        if prediction >= 0.90:
            status_str = "Excellent"
            risk = "Low"
        elif prediction >= 0.80:
            status_str = "Good"
            risk = "Low"
        elif prediction >= 0.70:
            status_str = "Average"
            risk = "Medium"
        else:
            status_str = "Poor"
            risk = "High"

        factors = ProductivityPredictor.explain(data)
        recommendations = ProductivityPredictor.generate_recommendations(data, prediction)
        confidence = ProductivityPredictor.get_confidence(db, data)

        # 3. Store prediction in audit history table
        try:
            history_record = PredictionHistory(
                team=str(line_id),
                department=data.department,
                predicted_productivity=prediction,
                confidence=confidence,
                model_version="productivity_xgb_v1.0",
                predicted_by="System (Realtime Sync)"
            )
            db.add(history_record)
            db.commit()
        except Exception as db_err:
            db.rollback()
            print(f"Failed to record prediction history audit: {str(db_err)}")

        return ProductivityResponse(
            predicted_productivity=prediction,
            confidence=confidence,
            status=status_str,
            risk_level=risk,
            factors=factors,
            recommendations=recommendations,
        )

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=f"Real-time prediction failed: {str(e)}"
        )


# =========================================================
# CHAT / AI CHAT
# =========================================================



@router.post("/chat", response_model=ChatResponse)
async def ask_ai_chat(data: ChatRequest):
    try:
        from app.agent.agent import GarmentOSAgent
        resp = await GarmentOSAgent.chat(data.message)
        return ChatResponse(reply=resp.reply)
    except Exception:
        return ChatResponse(reply="I am your GarmentOS AI Operations Assistant. How can I help optimize your production lines today?")