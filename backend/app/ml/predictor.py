import pandas as pd
from datetime import date
from app.ml.loader import productivity_model
from app.ml.features import engineer_features

def normalize_input(data: dict) -> dict:
    normalized = data.copy()
    
    # Normalize department (sweing / finishing)
    dept = str(normalized.get("department", "")).lower().strip()
    if "sew" in dept or "swe" in dept:
        normalized["department"] = "sweing"
    elif "finish" in dept:
        normalized["department"] = "finishing"
    else:
        normalized["department"] = "sweing"  # fallback default
        
    # Normalize quarter (Quarter1-Quarter5)
    qtr = str(normalized.get("quarter", "")).replace(" ", "").strip()
    if qtr in ["1", "q1", "Quarter1", "Quarter 1"]:
        normalized["quarter"] = "Quarter1"
    elif qtr in ["2", "q2", "Quarter2", "Quarter 2"]:
        normalized["quarter"] = "Quarter2"
    elif qtr in ["3", "q3", "Quarter3", "Quarter 3"]:
        normalized["quarter"] = "Quarter3"
    elif qtr in ["4", "q4", "Quarter4", "Quarter 4"]:
        normalized["quarter"] = "Quarter4"
    elif qtr in ["5", "q5", "Quarter5", "Quarter 5"]:
        normalized["quarter"] = "Quarter5"
    else:
        normalized["quarter"] = "Quarter1"  # fallback default
        
    # Normalize day
    day = str(normalized.get("day", "")).capitalize().strip()
    valid_days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
    if day in valid_days:
        normalized["day"] = day
    else:
        normalized["day"] = "Monday"  # fallback default
        
    # Normalize team (int 1-12)
    try:
        team_val = int(normalized.get("team", 1))
        if team_val < 1 or team_val > 12:
            normalized["team"] = 1
        else:
            normalized["team"] = team_val
    except Exception:
        normalized["team"] = 1
        
    return normalized

def predict_productivity(data: dict) -> float:
    # Always normalize the input data first to ensure categories match OneHotEncoder
    normalized_data = normalize_input(data)
    df = pd.DataFrame([normalized_data])
    df = engineer_features(df, is_training=False)
    prediction = productivity_model.predict(df)
    # Productivity is a score usually between 0.0 and 1.2. Bound it logically between 0 and 1.2
    return max(0.0, min(1.2, float(prediction[0])))

def explain_prediction(data: dict) -> list[dict]:
    # Use baseline to compute marginal contributions (OAT)
    baseline = {
        "quarter": "Quarter1",
        "department": "sweing",
        "day": "Monday",
        "team": 1,
        "targeted_productivity": 0.75,
        "smv": 22.0,
        "wip": 500.0,
        "over_time": 1500,
        "incentive": 20,
        "idle_time": 0.0,
        "idle_men": 0,
        "no_of_style_change": 0,
        "no_of_workers": 30.0
    }
    
    # We explain key variables the user controls
    features_to_explain = {
        "no_of_workers": "Workers Assigned",
        "over_time": "Overtime Hours",
        "incentive": "Financial Incentive",
        "smv": "Standard Minute Value (SMV)",
        "wip": "Work-in-Progress (WIP)",
        "idle_time": "Idle Time Duration",
        "idle_men": "Idle Workers Count",
        "no_of_style_change": "Style Changes",
        "targeted_productivity": "Target Productivity"
    }
    
    actual_data = normalize_input(data)
    pred_actual = predict_productivity(actual_data)
    
    impacts = []
    for feat, label in features_to_explain.items():
        # Replace only this feature with baseline
        temp_data = actual_data.copy()
        temp_data[feat] = baseline[feat]
        pred_without = predict_productivity(temp_data)
        
        # Impact is how much this specific value added or subtracted
        val_impact = pred_actual - pred_without
        # Convert to percentage
        imp_pct = val_impact * 100
        impacts.append((feat, label, imp_pct))
        
    # Sort by magnitude of impact
    impacts.sort(key=lambda x: abs(x[2]), reverse=True)
    
    factors = []
    for feat, label, imp in impacts:
        if abs(imp) < 0.05:
            continue
        sign = "+" if imp > 0 else ""
        factors.append({
            "name": label,
            "impact": round(imp, 1),
            "label": f"{sign}{round(imp, 1)}%"
        })
        
    return factors

def generate_recommendations(data: dict, prediction: float) -> list[str]:
    recs = []
    
    target = data.get("targeted_productivity", 0.80)
    workers = data.get("no_of_workers", 0.0)
    overtime = data.get("over_time", 0)
    incentive = data.get("incentive", 0)
    idle_time = data.get("idle_time", 0.0)
    idle_men = data.get("idle_men", 0)
    style_changes = data.get("no_of_style_change", 0)
    
    # Target comparison
    if prediction >= target:
        recs.append(f"Expected productivity ({prediction:.1%}) is above target ({target:.1%}). Keep up the current line setting!")
    else:
        recs.append(f"Expected productivity ({prediction:.1%}) is below target ({target:.1%}). Line adjustment recommended.")
        
    # Staffing / Workers
    if workers > 45:
        recs.append("Current staffing level is sufficient. No additional line operators required.")
    elif workers < 25 and workers > 0:
        recs.append(f"Low line staffing ({int(workers)} operators). Consider assigning 5-10 more workers to optimize line throughput.")
        
    # Overtime
    if overtime > 4000:
        recs.append("High overtime hours logged (over 4,000 mins). Monitor worker fatigue, as it can cause defects and safety risks.")
    else:
        recs.append("Overtime hours are within safe limits. Good workload balance.")
        
    # Incentive
    if incentive >= 40:
        recs.append("High financial incentives are active, boosting team motivation and keeping line speeds high.")
    elif incentive == 0:
        recs.append("No financial incentives active. Introduce a minor incentive (e.g. 20-30 LKR/unit above target) to boost performance.")
        
    # Idle conditions
    if idle_time > 0 or idle_men > 0:
        recs.append(f"Idle bottlenecks detected ({idle_men} idle workers or {idle_time}h idle time). Resolve material feeding delays immediately.")
    else:
        recs.append("Material logistics and feeding line are fully synchronized. Zero idle delays expected.")
        
    # Style Changes
    if style_changes > 0:
        recs.append(f"{style_changes} style change(s) scheduled. Ensure secondary sewing patterns and machine attachments are prepared ahead.")
        
    return recs