from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.database import get_db
from app.schemas.prediction import (
    PredictionCreate,
    PredictionResponse,
)
from app.crud.prediction import (
    create_prediction,
    get_predictions,
    update_prediction_actual,
)

router = APIRouter()

@router.post(
    "/",
    response_model=PredictionResponse
)
def save_prediction(
    prediction: PredictionCreate,
    db: Session = Depends(get_db)
):
    return create_prediction(db, prediction)

@router.get(
    "/",
    response_model=list[PredictionResponse]
)
def read_predictions(
    db: Session = Depends(get_db)
):
    return get_predictions(db)

@router.put(
    "/{id}/actual",
    response_model=PredictionResponse
)
def set_actual_productivity(
    id: int,
    actual_productivity: float,
    db: Session = Depends(get_db)
):
    prediction = update_prediction_actual(db, id, actual_productivity)
    if not prediction:
        raise HTTPException(status_code=404, detail="Prediction record not found")
    return prediction