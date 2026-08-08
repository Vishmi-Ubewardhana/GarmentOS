import joblib
import pandas as pd

from pathlib import Path


# ============================================================
# MODEL PATH
# ============================================================

APP_DIR = Path(__file__).resolve().parent.parent

MODEL_PATH = (
    APP_DIR
    / "ml"
    / "models"
    / "productivity_model.pkl"
)

print("Loading model from:", MODEL_PATH)


# ============================================================
# LOAD MODEL
# ============================================================

if not MODEL_PATH.exists():
    raise FileNotFoundError(
        f"Productivity model not found at: {MODEL_PATH}"
    )

pipeline = joblib.load(MODEL_PATH)

print("Productivity model loaded successfully.")


# ============================================================
# PRODUCTIVITY PREDICTOR
# ============================================================

class ProductivityPredictor:

    @staticmethod
    def predict(data):

        # Prevent division by zero
        workers = max(data.no_of_workers, 1)

        # ----------------------------------------------------
        # Features used by the trained model
        # ----------------------------------------------------

        features = {

            "quarter": data.quarter,

            "department": data.department,

            "day": data.day,

            "team": data.team,

            "targeted_productivity":
                data.targeted_productivity,

            "smv":
                data.smv,

            "wip":
                data.wip,

            # Dataset originally contains missing WIP values.
            # For prediction we assume WIP is available.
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

            # TODO:
            # Replace with today's actual month later.
            "month": 7,

            "over_time_per_worker":
                data.over_time / workers,

            "incentive_per_worker":
                data.incentive / workers,
        }

        # ----------------------------------------------------
        # Convert to DataFrame
        # ----------------------------------------------------

        df = pd.DataFrame([features])

        print("Prediction input:")
        print(df)

        # ----------------------------------------------------
        # Run ML model
        # ----------------------------------------------------

        prediction = pipeline.predict(df)[0]

        # ----------------------------------------------------
        # Confidence
        # ----------------------------------------------------

        # IMPORTANT:
        # This is currently a placeholder.
        # It is NOT a real model confidence score.
        confidence = 95.0

        return float(prediction), confidence