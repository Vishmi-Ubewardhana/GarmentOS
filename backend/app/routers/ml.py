from fastapi import APIRouter, HTTPException

from app.schemas.ml import (
    ProductivityRequest,
    ProductivityResponse,
    FactorImpact,
)

from app.services.predictor import ProductivityPredictor


router = APIRouter()


# ============================================================
# PRODUCTIVITY PREDICTION
# ============================================================

@router.post(
    "/productivity/predict",
    response_model=ProductivityResponse
)
def predict_productivity(data: ProductivityRequest):

    try:

        # ----------------------------------------------------
        # Run ML model
        # ----------------------------------------------------

        prediction, confidence = (
            ProductivityPredictor.predict(data)
        )

        # ----------------------------------------------------
        # Convert prediction to percentage
        # ----------------------------------------------------

        prediction = prediction * 100

        prediction = round(prediction, 2)

        # ----------------------------------------------------
        # Determine status and risk
        # ----------------------------------------------------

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

        # ----------------------------------------------------
        # Factor analysis
        # ----------------------------------------------------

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

        # ----------------------------------------------------
        # Recommendations
        # ----------------------------------------------------

        recommendations = []

        if prediction >= 90:

            recommendations = [
                "Current staffing is sufficient.",
                "Maintain the current production schedule.",
                "No additional workers are required.",
                "Expected productivity is above the target."
            ]

        elif prediction >= 80:

            recommendations = [
                "Current production performance is good.",
                "Consider reducing idle time.",
                "Monitor overtime levels.",
                "Maintain the current team structure."
            ]

        elif prediction >= 70:

            recommendations = [
                "Productivity is at an average level.",
                "Review worker allocation.",
                "Reduce idle time where possible.",
                "Monitor production progress closely."
            ]

        else:

            recommendations = [
                "Productivity risk is high.",
                "Review team allocation.",
                "Investigate idle time.",
                "Check machine availability.",
                "Consider additional supervision."
            ]

        # ----------------------------------------------------
        # Return response
        # ----------------------------------------------------

        return ProductivityResponse(

            predicted_productivity=prediction,

            confidence=confidence,

            status=status,

            risk_level=risk,

            factors=factors,

            recommendations=recommendations,
        )

    except Exception as e:

        raise HTTPException(
            status_code=500,
            detail=f"Prediction failed: {str(e)}"
        )