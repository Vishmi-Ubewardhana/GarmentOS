from fastapi import APIRouter, HTTPException
from app.schemas.ml import ProductivityRequest, ProductivityResponse
from app.ml.predictor import predict_productivity

router = APIRouter()

@router.post("/predict", response_model=ProductivityResponse)
def predict(payload: ProductivityRequest):
    try:
        # Pydantic v2 uses model_dump()
        prediction = predict_productivity(payload.model_dump())
        return ProductivityResponse(predicted_productivity=prediction)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
