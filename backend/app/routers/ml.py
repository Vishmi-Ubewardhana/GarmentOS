from fastapi import APIRouter, HTTPException

from app.schemas.ml import (
    ProductivityRequest,
    ProductivityResponse,
    FactorImpact,
)

from app.services.predictor import ProductivityPredictor


router = APIRouter()


# =========================================================
# PRODUCTIVITY PREDICTION
# =========================================================

@router.post(
    "/productivity/predict",
    response_model=ProductivityResponse
)
def predict_productivity(
    data: ProductivityRequest
):

    try:

        # -------------------------------------------------
        # Run ML model
        # -------------------------------------------------

        raw_prediction = (
            ProductivityPredictor.predict(data)
        )

        # -------------------------------------------------
        # Convert model output to percentage
        # -------------------------------------------------

        prediction = raw_prediction * 100

        prediction = round(
            prediction,
            2
        )

        # -------------------------------------------------
        # Status and risk
        # -------------------------------------------------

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

        # -------------------------------------------------
        # Factor analysis
        # -------------------------------------------------

        factors = calculate_factors(data)

        # -------------------------------------------------
        # Recommendations
        # -------------------------------------------------

        recommendations = generate_recommendations(
            data,
            prediction
        )

        # -------------------------------------------------
        # Response
        # -------------------------------------------------

        return ProductivityResponse(

            predicted_productivity=prediction,

            # Real confidence not implemented yet
            confidence=None,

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


# =========================================================
# FACTOR ANALYSIS
# =========================================================

def calculate_factors(data):

    factors = []

    # Worker availability
    if data.no_of_workers > 0:

        factors.append(
            FactorImpact(
                name="Workers",
                impact=0,
                label="Available"
            )
        )

    # Idle time
    if data.idle_time == 0:

        factors.append(
            FactorImpact(
                name="Idle Time",
                impact=0,
                label="Low"
            )
        )

    else:

        factors.append(
            FactorImpact(
                name="Idle Time",
                impact=0,
                label="Needs Attention"
            )
        )

    # Overtime
    if data.over_time > 0:

        factors.append(
            FactorImpact(
                name="Overtime",
                impact=0,
                label="Present"
            )
        )

    # Incentive
    if data.incentive > 0:

        factors.append(
            FactorImpact(
                name="Incentive",
                impact=0,
                label="Available"
            )
        )

    return factors


# =========================================================
# RECOMMENDATIONS
# =========================================================

def generate_recommendations(
    data,
    prediction
):

    recommendations = []

    # Productivity
    if prediction >= 90:

        recommendations.append(
            "Expected productivity is above target."
        )

    elif prediction >= 80:

        recommendations.append(
            "Productivity is within an acceptable range."
        )

    else:

        recommendations.append(
            "Review the production team's performance."
        )

    # Workers
    if data.no_of_workers > 0:

        recommendations.append(
            "Current worker allocation can be reviewed "
            "against production requirements."
        )

    # Idle time
    if data.idle_time > 0:

        recommendations.append(
            "Reduce idle time to improve productivity."
        )

    # Overtime
    if data.over_time > 0:

        recommendations.append(
            "Monitor overtime to prevent excessive workload."
        )

    # WIP
    if data.wip > 0:

        recommendations.append(
            "Monitor work-in-progress against production capacity."
        )

    return recommendations