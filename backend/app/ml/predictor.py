import pandas as pd
from app.ml.loader import productivity_model
from app.ml.features import engineer_features

def predict_productivity(data: dict) -> float:
    df = pd.DataFrame([data])
    df = engineer_features(df, is_training=False)
    prediction = productivity_model.predict(df)
    return float(prediction[0])