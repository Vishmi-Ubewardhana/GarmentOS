import pandas as pd
from datetime import date

def normalize_department(value: str) -> str:
    value = value.strip().lower()

    mapping = {
        "sewing": "sweing",
        "sweing": "sweing",
        "finishing": "finishing",
    }

    return mapping.get(value, value)

def normalize_quarter(value: str) -> str:
    value = value.strip()

    if value.lower().startswith("quarter"):
        number = value.lower().replace("quarter", "").strip()

        return f"Quarter{number}"

    return value

def engineer_features(df: pd.DataFrame, is_training: bool = False) -> pd.DataFrame:
    """
    Recreates the exact feature engineering used during training.
    Must produce identical columns whether called from train.py or predictor.py.
    """
    df = df.copy()

    if is_training:
        # only meaningful when wip was genuinely missing in the raw CSV
        df['wip_missing'] = df['wip'].isna().astype(int)
        df['wip'] = df['wip'].fillna(0)
        df['month'] = pd.to_datetime(df['date'], format='%m/%d/%Y').dt.month
    else:
        # live API request: wip is always user-supplied, so never "missing"
        df['wip_missing'] = 0
        if 'production_date' in df.columns and not df['production_date'].isna().all():
            df['month'] = pd.to_datetime(df['production_date']).dt.month
        elif 'date' in df.columns and not df['date'].isna().all():
            df['month'] = pd.to_datetime(df['date']).dt.month
        else:
            df['month'] = date.today().month

    df['over_time_per_worker'] = df['over_time'] / df['no_of_workers'].replace(0, 1)
    df['incentive_per_worker'] = df['incentive'] / df['no_of_workers'].replace(0, 1)

    return df