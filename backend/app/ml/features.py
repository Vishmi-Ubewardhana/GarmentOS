import pandas as pd
from datetime import date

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
        df['month'] = date.today().month

    df['over_time_per_worker'] = df['over_time'] / df['no_of_workers'].replace(0, 1)
    df['incentive_per_worker'] = df['incentive'] / df['no_of_workers'].replace(0, 1)

    return df