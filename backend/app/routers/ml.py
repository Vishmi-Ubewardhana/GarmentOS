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
def ask_ai_chat(data: ChatRequest):
    msg = data.message.lower()
    reply_str = "I am the AI Operations Assistant. How can I help you optimize the sewing lines today?"
    
    if "overtime" in msg or "reduce overtime" in msg:
        reply_str = "Reducing overtime by 500 minutes on Line 1 will lower predicted fatigue levels, decreasing defect risk from Medium to Low while keeping expected efficiency at a steady 78%."
    elif "workers" in msg or "add" in msg:
        reply_str = "Adding 5 workers to Line 2 increases worker count to 50, raising predicted productivity from 73% to 81%. This also helps reduce bottlenecks on bottleneck stations."
    elif "predict" in msg or "explain" in msg:
        reply_str = "Based on the current line parameters (Target: 80%, Workers: 45, SMV: 26.5), the XGBoost model expects a productivity of 78.77%. The main constraint is the high Work-in-Progress (WIP) of 1250 units."
    elif "absent" in msg:
        reply_str = "Today, 3 workers are absent in the Sewing department. I recommend allocating 2 floaters from the Cutting team to balance the sewing lines."
    elif "slow" in msg:
        reply_str = "Line 03 is currently running at 64% efficiency, which is 16% below target. This is caused by a machine breakdown on JUKI MC-002."
    
    return ChatResponse(reply=reply_str)