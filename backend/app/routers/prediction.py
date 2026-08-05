from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db

from app.schemas.prediction import (
    PredictionCreate,
    PredictionResponse,
)

from app.crud.prediction import (
    create_prediction,
    get_predictions,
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