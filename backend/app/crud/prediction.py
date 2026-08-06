from sqlalchemy.orm import Session
from app.models.prediction import PredictionHistory
from app.schemas.prediction import PredictionCreate

def create_prediction(db: Session, prediction: PredictionCreate):
    db_prediction = PredictionHistory(
        team=prediction.team,
        department=prediction.department,
        predicted_productivity=prediction.predicted_productivity,
        confidence=prediction.confidence,
        predicted_by=prediction.predicted_by,
    )
    db.add(db_prediction)
    db.commit()
    db.refresh(db_prediction)
    return db_prediction

def get_predictions(db: Session):
    return (
        db.query(PredictionHistory)
        .order_by(PredictionHistory.created_at.desc())
        .all()
    )

def get_prediction(db: Session, prediction_id: int):
    return (
        db.query(PredictionHistory)
        .filter(PredictionHistory.id == prediction_id)
        .first()
    )

def update_prediction_actual(db: Session, prediction_id: int, actual_productivity: float):
    db_prediction = db.query(PredictionHistory).filter(PredictionHistory.id == prediction_id).first()
    if db_prediction:
        db_prediction.actual_productivity = actual_productivity
        db.commit()
        db.refresh(db_prediction)
    return db_prediction