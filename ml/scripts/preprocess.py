# ml/scripts/preprocess.py
import sys
from pathlib import Path

# reach into backend/ to import the canonical feature function
sys.path.append(str(Path(__file__).resolve().parents[2] / "backend"))
from app.ml.features import engineer_features

# usage inside train.py:
# df = engineer_features(raw_df, is_training=True)