from typing import Any, Dict, Iterable


def analyze_productivity(predicted_productivity: float, target_productivity: float) -> Dict[str, Any]:
    """Return deterministic business metrics for a productivity prediction."""
    target_gap = predicted_productivity - target_productivity
    return {
        "predicted_productivity": round(predicted_productivity, 4),
        "target_productivity": round(target_productivity, 4),
        "target_gap": round(target_gap, 4),
        "target_gap_percentage_points": round(target_gap * 100, 2),
        "meets_target": target_gap >= 0,
    }


def summarize_prediction_history(records: Iterable[Any]) -> Dict[str, Any]:
    """Calculate stable summary statistics from prediction history records."""
    records = list(records)
    predicted = [float(record.predicted_productivity) for record in records]
    actual = [
        float(record.actual_productivity)
        for record in records
        if record.actual_productivity is not None
    ]

    summary: Dict[str, Any] = {
        "record_count": len(records),
        "actual_record_count": len(actual),
        "average_predicted_productivity": round(sum(predicted) / len(predicted), 4) if predicted else None,
        "average_actual_productivity": round(sum(actual) / len(actual), 4) if actual else None,
    }
    if actual:
        paired = [
            (float(record.predicted_productivity), float(record.actual_productivity))
            for record in records
            if record.actual_productivity is not None
        ]
        summary["mean_absolute_error"] = round(
            sum(abs(prediction - observed) for prediction, observed in paired) / len(paired),
            4,
        )
    else:
        summary["mean_absolute_error"] = None
    return summary
