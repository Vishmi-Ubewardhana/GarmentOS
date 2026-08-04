import pandas as pd
from datetime import date
from app.ml.loader import productivity_model

def predict_productivity(data: dict):
    df = pd.DataFrame([data])

    # Recreate the same engineered features used at training time
    df['wip_missing'] = 0  # user supplied a real wip value, so it's not missing
    df['month'] = date.today().month  # or accept a date field from the client instead
    df['over_time_per_worker'] = df['over_time'] / df['no_of_workers'].replace(0, 1)
    df['incentive_per_worker'] = df['incentive'] / df['no_of_workers'].replace(0, 1)

    prediction = productivity_model.predict(df)
    return float(prediction[0])