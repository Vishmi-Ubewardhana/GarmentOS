from pathlib import Path

import joblib
import pandas as pd


# =========================================================
# MODEL PATH
# =========================================================

APP_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    APP_DIR
    / "ml"
    / "models"
    / "productivity_model.pkl"
)


# =========================================================
# LOAD MODEL
# =========================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Productivity model not found: {MODEL_PATH}"
    )


pipeline = joblib.load(MODEL_PATH)

print(
    f"Productivity model loaded successfully: {MODEL_PATH}"
)


# =========================================================
# PRODUCTIVITY PREDICTOR
# =========================================================

class ProductivityPredictor:

    @staticmethod
    def predict(data):

        # -------------------------------------------------
        # Derived values
        # -------------------------------------------------

        workers = max(data.no_of_workers, 1)

        month = data.production_date.month

        overtime_per_worker = (
            data.over_time / workers
        )

        incentive_per_worker = (
            data.incentive / workers
        )

        # -------------------------------------------------
        # Model features
        # -------------------------------------------------

        features = {
            "quarter": data.quarter,
            "department": data.department,
            "day": data.day,
            "team": data.team,

            "targeted_productivity":
                data.targeted_productivity,

            "smv": data.smv,

            "wip": data.wip,

            "wip_missing": 0,

            "over_time":
                data.over_time,

            "incentive":
                data.incentive,

            "idle_time":
                data.idle_time,

            "idle_men":
                data.idle_men,

            "no_of_style_change":
                data.no_of_style_change,

            "no_of_workers":
                workers,

            # Derived from production_date
            "month":
                month,

            # Derived values
            "over_time_per_worker":
                overtime_per_worker,

            "incentive_per_worker":
                incentive_per_worker,
        }

        # -------------------------------------------------
        # Convert to DataFrame
        # -------------------------------------------------

        df = pd.DataFrame([features])

        # -------------------------------------------------
        # Run ML model
        # -------------------------------------------------

        prediction = pipeline.predict(df)[0]

        return float(prediction)