from sqlalchemy.orm import Session
from app.models.prediction import PredictionHistory
from app.schemas.prediction import PredictionCreate
from typing import Optional
from datetime import date, datetime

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

def get_predictions(
    db: Session,
    team: Optional[str] = None,
    department: Optional[str] = None,
    from_date: Optional[date] = None,
    to_date: Optional[date] = None
):
    query = db.query(PredictionHistory)
    if team:
        query = query.filter(PredictionHistory.team == team)
    if department:
        query = query.filter(PredictionHistory.department == department)
    if from_date:
        query = query.filter(PredictionHistory.created_at >= datetime.combine(from_date, datetime.min.time()))
    if to_date:
        query = query.filter(PredictionHistory.created_at <= datetime.combine(to_date, datetime.max.time()))
    return query.order_by(PredictionHistory.created_at.desc()).all()

def get_prediction(db: Session, prediction_id: int):
    return (
        db.query(PredictionHistory)
        .filter(PredictionHistory.id == prediction_id)
        .first()
    )

def delete_prediction(db: Session, prediction_id: int) -> bool:
    db_prediction = db.query(PredictionHistory).filter(PredictionHistory.id == prediction_id).first()
    if db_prediction:
        db.delete(db_prediction)
        db.commit()
        return True
    return False

def update_prediction_actual(db: Session, prediction_id: int, actual_productivity: float):
    db_prediction = db.query(PredictionHistory).filter(PredictionHistory.id == prediction_id).first()
    if db_prediction:
        db_prediction.actual_productivity = actual_productivity
        db.commit()
        db.refresh(db_prediction)
    return db_prediction

def get_predictions_dashboard(db: Session) -> dict:
    all_preds = db.query(PredictionHistory).all()
    total = len(all_preds)
    if total == 0:
        return {
            "total_predictions": 0,
            "avg_predicted": 0.0,
            "avg_actual": 0.0,
            "mae": 0.0,
            "high_risk_count": 0
        }
    
    avg_pred = sum(p.predicted_productivity for p in all_preds) / total
    
    actuals = [p.actual_productivity for p in all_preds if p.actual_productivity is not None]
    avg_act = sum(actuals) / len(actuals) if actuals else 0.0
    
    # Calculate MAE
    matched = [p for p in all_preds if p.actual_productivity is not None]
    mae = sum(abs(p.predicted_productivity - p.actual_productivity) for p in matched) / len(matched) if matched else 0.0
    
    high_risk = sum(1 for p in all_preds if p.predicted_productivity < 0.70)
    
    return {
        "total_predictions": total,
        "avg_predicted": round(avg_pred, 4),
        "avg_actual": round(avg_act, 4),
        "mae": round(mae, 4),
        "high_risk_count": high_risk
    }

def get_predictions_trend(db: Session, limit: int = 15) -> list[dict]:
    from sqlalchemy import func
    results = (
        db.query(
            func.date(PredictionHistory.created_at).label("date_label"),
            func.avg(PredictionHistory.predicted_productivity).label("avg_pred"),
            func.avg(PredictionHistory.actual_productivity).label("avg_act")
        )
        .group_by("date_label")
        .order_by("date_label")
        .limit(limit)
        .all()
    )
    
    return [
        {
            "date": str(r.date_label),
            "predicted": round(float(r.avg_pred), 4) if r.avg_pred is not None else 0.0,
            "actual": round(float(r.avg_act), 4) if r.avg_act is not None else None
        }
        for r in results
    ]

def get_team_comparison(db: Session) -> list[dict]:
    from sqlalchemy import func
    results = (
        db.query(
            PredictionHistory.team,
            func.avg(PredictionHistory.predicted_productivity).label("avg_pred"),
            func.avg(PredictionHistory.actual_productivity).label("avg_act"),
            func.count(PredictionHistory.id).label("cnt")
        )
        .group_by(PredictionHistory.team)
        .order_by(PredictionHistory.team)
        .all()
    )
    
    return [
        {
            "team": str(r.team),
            "avg_predicted": round(float(r.avg_pred), 4) if r.avg_pred is not None else 0.0,
            "avg_actual": round(float(r.avg_act), 4) if r.avg_act is not None else None,
            "prediction_count": int(r.cnt)
        }
        for r in results
    ]

def get_model_accuracy(db: Session) -> dict:
    matched = db.query(PredictionHistory).filter(PredictionHistory.actual_productivity.isnot(None)).all()
    size = len(matched)
    if size == 0:
        return {
            "mae": 0.0,
            "rmse": 0.0,
            "sample_size": 0,
            "status": "No validation data available. Log actual productivity values to calculate model accuracy."
        }
    
    mae = sum(abs(p.predicted_productivity - p.actual_productivity) for p in matched) / size
    mse = sum((p.predicted_productivity - p.actual_productivity) ** 2 for p in matched) / size
    rmse = mse ** 0.5
    
    status = "Optimal"
    if mae > 0.15:
        status = "Needs Retraining"
    elif size < 5:
        status = "Insufficient Validation Samples"
        
    return {
        "mae": round(mae, 4),
        "rmse": round(rmse, 4),
        "sample_size": size,
        "status": status
    }