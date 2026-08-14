from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from app.database import get_db
from datetime import date
from typing import Optional, List

from app.schemas.prediction import (
    PredictionCreate,
    PredictionResponse,
    PredictionDashboard,
    TrendPoint,
    TeamComparison,
    ModelAccuracy
)

from app.crud.prediction import (
    create_prediction,
    get_predictions,
    get_prediction,
    delete_prediction,
    update_prediction_actual,
    get_predictions_dashboard,
    get_predictions_trend,
    get_team_comparison,
    get_model_accuracy
)

router = APIRouter()

@router.post("/", response_model=PredictionResponse)
def save_prediction(
    prediction: PredictionCreate,
    db: Session = Depends(get_db)
):
    return create_prediction(db, prediction)

@router.get("/", response_model=List[PredictionResponse])
def read_predictions(
    team: Optional[str] = Query(None),
    department: Optional[str] = Query(None),
    from_date: Optional[date] = Query(None, alias="from"),
    to_date: Optional[date] = Query(None, alias="to"),
    db: Session = Depends(get_db)
):
    return get_predictions(
        db,
        team=team,
        department=department,
        from_date=from_date,
        to_date=to_date
    )

@router.get("/dashboard", response_model=PredictionDashboard)
def read_predictions_dashboard(db: Session = Depends(get_db)):
    return get_predictions_dashboard(db)

@router.get("/trend", response_model=List[TrendPoint])
def read_predictions_trend(
    limit: int = Query(15, ge=1, le=100),
    db: Session = Depends(get_db)
):
    return get_predictions_trend(db, limit=limit)

@router.get("/team-comparison", response_model=List[TeamComparison])
def read_team_comparison(db: Session = Depends(get_db)):
    return get_team_comparison(db)

@router.get("/accuracy", response_model=ModelAccuracy)
def read_model_accuracy(db: Session = Depends(get_db)):
    return get_model_accuracy(db)

@router.get("/{id}", response_model=PredictionResponse)
def read_prediction(id: int, db: Session = Depends(get_db)):
    prediction = get_prediction(db, id)
    if not prediction:
        raise HTTPException(status_code=404, detail="Prediction record not found")
    return prediction

@router.delete("/{id}")
def destroy_prediction(id: int, db: Session = Depends(get_db)):
    success = delete_prediction(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Prediction record not found")
    return {"message": "Prediction deleted successfully"}

@router.put("/{id}/actual", response_model=PredictionResponse)
def set_actual_productivity(
    id: int,
    actual_productivity: float = Query(..., ge=0.0, le=1.2),
    db: Session = Depends(get_db)
):
    prediction = update_prediction_actual(db, id, actual_productivity)
    if not prediction:
        raise HTTPException(status_code=404, detail="Prediction record not found")
    return prediction