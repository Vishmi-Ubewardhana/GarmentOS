import joblib
from pathlib import Path

MODEL_DIR = Path(__file__).parent / "models"
productivity_model = joblib.load(MODEL_DIR / "productivity_model.pkl")
print("✅ Productivity model loaded successfully")