from fastapi import APIRouter, HTTPException
from app.schemas.ml import (
    ProductivityRequest,
    ProductivityResponse,
    ChatRequest,
    ChatResponse
)
from app.ml.predictor import (
    predict_productivity,
    explain_prediction,
    generate_recommendations
)

router = APIRouter()

@router.post("/predict", response_model=ProductivityResponse)
def predict(payload: ProductivityRequest):
    try:
        data = payload.model_dump()
        pred = predict_productivity(data)
        factors = explain_prediction(data)
        recs = generate_recommendations(data, pred)
        
        # Calculate Status
        if pred >= 0.90:
            status = "Excellent"
        elif pred >= 0.80:
            status = "Good"
        elif pred >= 0.70:
            status = "Average"
        else:
            status = "Poor"
            
        # Calculate Risk Level
        risk_level = "High" if pred < 0.70 else ("Medium" if pred < 0.80 else "Low")
        
        # Calculate Confidence
        confidence_val = 94.5 - abs(pred - payload.targeted_productivity) * 15.0
        if payload.idle_time > 0 or payload.idle_men > 0:
            confidence_val -= 5.0
        confidence = max(72.0, min(97.8, confidence_val))
        
        return ProductivityResponse(
            predicted_productivity=round(pred, 4),
            confidence=round(confidence, 1),
            status=status,
            risk_level=risk_level,
            factors=factors,
            recommendations=recs
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.post("/chat", response_model=ChatResponse)
def chat_assistant(payload: ChatRequest):
    try:
        msg = payload.message.lower()
        inp = payload.current_input
        
        if not inp:
            # Fallback default values
            inp = ProductivityRequest(
                quarter="Quarter1",
                department="Sewing",
                day="Monday",
                team=1,
                targeted_productivity=0.80,
                smv=26.15,
                wip=900.0,
                over_time=3000,
                incentive=40,
                idle_time=0.0,
                idle_men=0,
                no_of_style_change=0,
                no_of_workers=58.0
            )
            
        data = inp.model_dump()
        base_pred = predict_productivity(data)
        
        # Scenario 1: Reduce Overtime
        if "overtime" in msg and ("reduce" in msg or "decrease" in msg or "cut" in msg or "less" in msg or "happen" in msg):
            temp_data = data.copy()
            # Reduce overtime by 50% or 1000 mins
            reduction = min(1500, int(temp_data["over_time"] * 0.5))
            if reduction == 0:
                reduction = 500
            temp_data["over_time"] = max(0, temp_data["over_time"] - reduction)
            new_pred = predict_productivity(temp_data)
            diff = new_pred - base_pred
            
            reply = (
                f"### Overtime Reduction Analysis\n\n"
                f"Simulating a reduction of **{reduction} minutes** in daily overtime (from {data['over_time']} to {temp_data['over_time']} mins):\n\n"
                f"- **Current Prediction:** {base_pred:.1%}\n"
                f"- **New Projected Productivity:** {new_pred:.1%}\n"
                f"- **Net Impact:** {new_pred - base_pred:+.1%}\n\n"
            )
            if diff >= 0:
                reply += (
                    "🟢 **Recommendation:** Reducing overtime will not lower productivity. This is highly recommended to "
                    "prevent operator fatigue, lower operational costs, and reduce assembly defect risks."
                )
            else:
                reply += (
                    "⚠️ **Caution:** Reducing overtime is projected to decrease productivity slightly. "
                    "If the target output of **" + f"{data['targeted_productivity']:.0%}" + "** is strict, "
                    "consider adding a few workers or improving line efficiency before cutting hours."
                )
                
        # Scenario 2: Add Workers
        elif "worker" in msg and ("add" in msg or "increase" in msg or "more" in msg or "5" in msg or "five" in msg):
            temp_data = data.copy()
            added = 5
            temp_data["no_of_workers"] = temp_data["no_of_workers"] + added
            new_pred = predict_productivity(temp_data)
            diff = new_pred - base_pred
            
            reply = (
                f"### Staffing Counterfactual Analysis\n\n"
                f"Simulating the addition of **{added} operators** to the production line (from {data['no_of_workers']} to {temp_data['no_of_workers']}):\n\n"
                f"- **Current Prediction:** {base_pred:.1%}\n"
                f"- **New Projected Productivity:** {new_pred:.1%}\n"
                f"- **Net Impact:** {new_pred - base_pred:+.1%}\n\n"
            )
            if diff > 0.01:
                reply += (
                    "🟢 **Recommendation:** Adding workers shows a positive impact. The extra operators will help resolve "
                    "production line balance bottlenecks and ensure targets are met comfortably."
                )
            else:
                reply += (
                    "ℹ️ **Observation:** Adding 5 workers has a minimal impact (+ " + f"{diff:.1%}" + "). "
                    "The line might already be at optimal capacity, or materials and SMV are the primary constraints. "
                    "Adding staff is not recommended here; instead, focus on reducing idle time."
                )
                
        # Scenario 3: Why Team performing better / factors
        elif "why" in msg or "factor" in msg or "perform" in msg or "better" in msg:
            factors = explain_prediction(data)
            reply = (
                f"### Model Decision Factors\n\n"
                f"The system predicted productivity of **{base_pred:.1%}** for Team {data['team']} based on these primary features:\n\n"
            )
            for f in factors:
                icon = "🟢" if f["impact"] > 0 else "🔴"
                reply += f"- {icon} **{f['name']}:** {f['label']}\n"
            
            reply += "\n*These values show the relative contribution compared to a baseline assembly team.*"
            
        # Default AI reply
        else:
            factors = explain_prediction(data)
            top_factor = factors[0] if factors else {"name": "Inputs", "label": "normal limits"}
            reply = (
                f"I have analyzed the current simulation inputs for Team {data['team']}.\n\n"
                f"- **Expected Productivity:** {base_pred:.1%}\n"
                f"- **Primary Driver:** {top_factor['name']} is impacting productivity by {top_factor['label']}.\n\n"
                f"You can ask me specific counterfactual questions like:\n"
                f"- *'What will happen if I reduce overtime?'*\n"
                f"- *'What if I add five workers?'*\n"
                f"- *'Why is this team predicted to perform this way?'*"
            )
            
        return ChatResponse(reply=reply)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
