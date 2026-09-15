from pathlib import Path
from datetime import date
import joblib
import shap
import pandas as pd
from sqlalchemy.orm import Session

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
print(f"Productivity model loaded successfully: {MODEL_PATH}")


SHAP_LABELS = {
    "no_of_workers": "Workers Assigned",
    "over_time": "Overtime Hours",
    "incentive": "Financial Incentive",
    "smv": "Standard Minute Value (SMV)",
    "wip": "Work-in-Progress (WIP)",
    "idle_time": "Idle Time Duration",
    "idle_men": "Idle Workers Count",
    "no_of_style_change": "Style Changes",
    "targeted_productivity": "Target Productivity",
    "quarter": "Production Quarter",
    "department": "Department",
    "day": "Production Day",
    "team": "Team",
    "wip_missing": "WIP Missing",
    "month": "Production Month",
    "over_time_per_worker": "Overtime per Worker",
    "incentive_per_worker": "Incentive per Worker",
}

# =========================================================
# PRODUCTIVITY PREDICTOR
# =========================================================

class ProductivityPredictor:

    _shap_explainer = None

    @staticmethod
    def _to_dict_and_normalize(data) -> dict:
        """
        Converts the incoming data (dict or ProductivityRequest schema) into
        a dictionary containing normalized features and calculated parameters
        aligned with the training dataset requirements.
        """
        # Convert schema model or dict to raw dictionary
        if hasattr(data, "model_dump"):
            raw_dict = data.model_dump()
        elif isinstance(data, dict):
            raw_dict = data.copy()
        else:
            raw_dict = getattr(data, "__dict__", {})

        # Extract and safely derive the date
        prod_date = raw_dict.get("production_date")
        if not prod_date:
            prod_date = date.today()
        elif isinstance(prod_date, str):
            try:
                prod_date = date.fromisoformat(prod_date)
            except Exception:
                prod_date = date.today()

        # Normalize department (sweing / finishing)
        dept = str(raw_dict.get("department", "")).lower().strip()
        if "sew" in dept or "swe" in dept:
            dept_normalized = "sweing"
        elif "finish" in dept:
            dept_normalized = "finishing"
        else:
            dept_normalized = "sweing"  # dataset default

        # Normalize quarter (Quarter1-Quarter5)
        qtr = str(raw_dict.get("quarter", "")).replace(" ", "").strip()
        if qtr in ["1", "q1", "Quarter1", "Quarter 1"]:
            qtr_normalized = "Quarter1"
        elif qtr in ["2", "q2", "Quarter2", "Quarter 2"]:
            qtr_normalized = "Quarter2"
        elif qtr in ["3", "q3", "Quarter3", "Quarter 3"]:
            qtr_normalized = "Quarter3"
        elif qtr in ["4", "q4", "Quarter4", "Quarter 4"]:
            qtr_normalized = "Quarter4"
        elif qtr in ["5", "q5", "Quarter5", "Quarter 5"]:
            qtr_normalized = "Quarter5"
        else:
            qtr_normalized = "Quarter1"

        # Normalize day
        day = str(raw_dict.get("day", "")).capitalize().strip()
        valid_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        if day not in valid_days:
            day_normalized = "Monday"
        else:
            day_normalized = day

        # Normalize team
        try:
            team_val = int(raw_dict.get("team", 1))
            if team_val < 1 or team_val > 12:
                team_normalized = 1
            else:
                team_normalized = team_val
        except Exception:
            team_normalized = 1

        # Extract features and handle edge bounds
        workers = max(int(raw_dict.get("no_of_workers", 1)), 1)
        over_time = max(int(raw_dict.get("over_time", 0)), 0)
        incentive = max(int(raw_dict.get("incentive", 0)), 0)

        # Engineer features
        normalized_dict = {
            "quarter": qtr_normalized,
            "department": dept_normalized,
            "day": day_normalized,
            "team": team_normalized,
            "targeted_productivity": float(raw_dict.get("targeted_productivity", 0.80)),
            "smv": float(raw_dict.get("smv", 22.0)),
            "wip": float(raw_dict.get("wip", 500.0)),
            "wip_missing": 0,
            "over_time": over_time,
            "incentive": incentive,
            "idle_time": float(raw_dict.get("idle_time", 0.0)),
            "idle_men": int(raw_dict.get("idle_men", 0)),
            "no_of_style_change": int(raw_dict.get("no_of_style_change", 0)),
            "no_of_workers": float(workers),
            "month": prod_date.month,
            "over_time_per_worker": over_time / workers,
            "incentive_per_worker": incentive / workers
        }
        return normalized_dict

    @classmethod
    def predict(cls, data) -> float:
        """
        Normalize input data and run predictions through the Scikit-learn Pipeline.
        """
        normalized_dict = cls._to_dict_and_normalize(data)
        df = pd.DataFrame([normalized_dict])
        prediction = pipeline.predict(df)[0]
        # Productivity score is bounded realistically between 0.0 and 1.2
        return max(0.0, min(1.2, float(prediction)))

    @classmethod
    def explain(cls, data) -> list[dict]:
        """
        Computes model-derived feature contributions with SHAP.

        Contributions are calculated in the model's productivity units and
        converted to percentage points for the API response. One-hot encoded
        category contributions are summed back into their source feature.
        """
        normalized_dict = cls._to_dict_and_normalize(data)
        frame = pd.DataFrame([normalized_dict])
        preprocessor = pipeline.named_steps["preprocess"]
        model = pipeline.named_steps["model"]
        transformed = preprocessor.transform(frame)

        if cls._shap_explainer is None:
            cls._shap_explainer = shap.TreeExplainer(model)

        shap_values = cls._shap_explainer.shap_values(transformed)
        if hasattr(shap_values, "values"):
            shap_values = shap_values.values
        shap_values = shap_values[0]

        feature_names = preprocessor.get_feature_names_out()
        source_features = []
        for transformed_name in feature_names:
            source_name = transformed_name.split("__", 1)[-1]
            for feature in normalized_dict:
                if source_name == feature or source_name.startswith(f"{feature}_"):
                    source_name = feature
                    break
            source_features.append(source_name)

        grouped_impacts = {}
        for source_name, shap_value in zip(source_features, shap_values):
            grouped_impacts[source_name] = grouped_impacts.get(source_name, 0.0) + float(shap_value)

        # Sort by absolute impact size
        impacts = sorted(
            grouped_impacts.items(),
            key=lambda item: abs(item[1]),
            reverse=True,
        )

        factors = []
        for feat, impact in impacts:
            imp = impact * 100
            if abs(imp) < 0.05:
                continue
            sign = "+" if imp > 0 else ""
            factors.append({
                "name": SHAP_LABELS.get(feat, feat.replace("_", " ").title()),
                "impact": round(imp, 1),
                "label": f"{sign}{round(imp, 1)}%"
            })

        return factors

    @staticmethod
    def generate_recommendations(data, prediction: float) -> list[str]:
        """
        Generates dynamic shopfloor interventions based on operation parameters.
        """
        if hasattr(data, "model_dump"):
            raw = data.model_dump()
        elif isinstance(data, dict):
            raw = data
        else:
            raw = getattr(data, "__dict__", {})

        recs = []

        target = float(raw.get("targeted_productivity", 0.80))
        workers = float(raw.get("no_of_workers", 0.0))
        overtime = int(raw.get("over_time", 0))
        incentive = int(raw.get("incentive", 0))
        idle_time = float(raw.get("idle_time", 0.0))
        idle_men = int(raw.get("idle_men", 0))
        style_changes = int(raw.get("no_of_style_change", 0))
        wip = float(raw.get("wip", 0.0))

        # Target comparison
        if prediction >= target:
            recs.append(f"Expected productivity ({prediction:.1%}) meets/exceeds target ({target:.1%}). Maintain configuration.")
        else:
            recs.append(f"Expected productivity ({prediction:.1%}) is below target ({target:.1%}). Line adjustment is required to meet targets.")

        # Staffing
        if workers > 45:
            recs.append("Line staffing is optimal. Additional operators are not required.")
        elif workers < 25 and workers > 0:
            recs.append(f"Low line staffing ({int(workers)} operators). Consider assigning 5-10 floaters to balance line throughput.")

        # Overtime
        if overtime > 4000:
            recs.append("High overtime minutes logged. Monitor worker fatigue to prevent defect rate spikes.")
        else:
            recs.append("Overtime hours are within safe limits. Good work-life balance.")

        # Incentives
        if incentive >= 40:
            recs.append("Active incentive tier is effectively motivating line productivity.")
        elif incentive == 0:
            recs.append("Zero financial incentives active. Introduce performance unit incentives (e.g. 20-30 LKR/unit above target) to boost motivation.")

        # Idle time bottlenecks
        if idle_time > 0 or idle_men > 0:
            recs.append(f"Idle bottlenecks detected ({idle_men} workers affected, {idle_time} mins downtime). Resolve breakdown or feeding delay.")
        else:
            recs.append("Material logistics synchronized. Zero idle delays expected.")

        # Style Changes
        if style_changes > 0:
            recs.append(f"{style_changes} style changes scheduled. Prepare sewing patterns at bottleneck stations.")

        # WIP buffer
        if wip > 1000:
            recs.append(f"Excessive Work-in-Progress (WIP: {int(wip)} units). Restrict input feed to clear sewing lines.")

        return recs

    @classmethod
    def get_confidence(cls, db: Session, data) -> float:
        """
        Dynamically calculates prediction confidence based on real shopfloor performance
        and out-of-distribution (OOD) penalty checks.
        """
        # 1. Base Accuracy: calculate from logged historical database MAE
        try:
            from app.models.prediction import PredictionHistory
            matched = db.query(PredictionHistory).filter(PredictionHistory.actual_productivity.isnot(None)).all()
            size = len(matched)
            if size >= 5:
                mae = sum(abs(p.predicted_productivity - p.actual_productivity) for p in matched) / size
                base_accuracy = max(0.60, min(0.99, 1.0 - mae))
            else:
                base_accuracy = 0.925  # baseline model performance
        except Exception:
            base_accuracy = 0.925

        # 2. Out-of-Distribution (OOD) Checks
        norm_dict = cls._to_dict_and_normalize(data)
        workers = norm_dict["no_of_workers"]
        idle_time = norm_dict["idle_time"]
        smv = norm_dict["smv"]
        wip = norm_dict["wip"]

        penalty = 0.0
        if workers < 5 or workers > 80:
            penalty += 0.05
        if idle_time > 120:
            penalty += 0.05
        if smv < 2.0 or smv > 55.0:
            penalty += 0.05
        if wip > 15000:
            penalty += 0.05

        confidence = base_accuracy - penalty
        return max(0.50, min(0.99, confidence))