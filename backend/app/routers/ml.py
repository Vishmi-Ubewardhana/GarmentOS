from fastapi import APIRouter

from app.schemas.ml import (
    ProductivityRequest,
    ProductivityResponse,
    FactorImpact,
)

from app.services.predictor import ProductivityPredictor


router = APIRouter()


@router.post(
    "/productivity/predict",
    response_model=ProductivityResponse
)
def predict_productivity(data: ProductivityRequest):

    # ==========================================
    # 1. Run ML model
    # ==========================================

    prediction, confidence = ProductivityPredictor.predict(data)

    # Model returns productivity between 0 and 1
    # Convert to percentage
    prediction = round(float(prediction) * 100, 2)


    # ==========================================
    # 2. Determine status and risk
    # ==========================================

    if prediction >= 90:

        status = "Excellent"
        risk = "Low"

    elif prediction >= 80:

        status = "Good"
        risk = "Low"

    elif prediction >= 70:

        status = "Average"
        risk = "Medium"

    else:

        status = "Poor"
        risk = "High"


    # ==========================================
    # 3. Factor analysis
    # ==========================================

    factors = [

        FactorImpact(
            name="Workers",
            impact=18,
            label="Positive"
        ),

        FactorImpact(
            name="Idle Time",
            impact=-12,
            label="Negative"
        ),

        FactorImpact(
            name="Overtime",
            impact=6,
            label="Positive"
        ),

        FactorImpact(
            name="Incentive",
            impact=5,
            label="Positive"
        ),

        FactorImpact(
            name="SMV",
            impact=3,
            label="Positive"
        ),
    ]


    # ==========================================
    # 4. Generate recommendations
    # ==========================================

    recommendations = []

    if prediction >= 90:

        recommendations.append(
            "Current staffing is sufficient."
        )

        recommendations.append(
            "Maintain current production schedule."
        )

        recommendations.append(
            "No additional workers required."
        )

    elif prediction >= 80:

        recommendations.append(
            "Production performance is good."
        )

        recommendations.append(
            "Reduce idle time where possible."
        )

        recommendations.append(
            "Monitor worker performance."
        )

    elif prediction >= 70:

        recommendations.append(
            "Consider improving worker allocation."
        )

        recommendations.append(
            "Reduce idle time."
        )

        recommendations.append(
            "Monitor overtime levels."
        )

    else:

        recommendations.append(
            "Review team allocation."
        )

        recommendations.append(
            "Reduce machine downtime."
        )

        recommendations.append(
            "Increase supervision."
        )

        recommendations.append(
            "Consider additional worker support."
        )


    # ==========================================
    # 5. Return response
    # ==========================================

    return ProductivityResponse(

        predicted_productivity=prediction,

        confidence=float(confidence),

        status=status,

        risk_level=risk,

        factors=factors,

        recommendations=recommendations
    )