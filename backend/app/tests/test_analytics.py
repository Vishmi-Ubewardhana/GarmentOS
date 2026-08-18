import unittest
import pandas as pd
import numpy as np

def run_outlier_detection(data_list):
    if not data_list:
        return []
    
    df = pd.DataFrame(data_list)
    df["rolling_mean"] = df["efficiency"].rolling(window=7, min_periods=1).mean()
    df["rolling_std"] = df["efficiency"].rolling(window=7, min_periods=1).std().fillna(0.0)

    outliers = []
    for idx, row in df.iterrows():
        eff = row["efficiency"]
        mean = row["rolling_mean"]
        std = row["rolling_std"]
        
        is_outlier = False
        label = "Normal"
        
        if std > 1.0:
            z_score = (eff - mean) / std
            if z_score > 1.75:
                is_outlier = True
                label = "High Anomaly (Spike)"
            elif z_score < -1.75:
                is_outlier = True
                label = "Low Anomaly (Drop)"
        
        outliers.append({
            "date": row["date"],
            "efficiency": float(eff),
            "rolling_mean": round(float(mean), 2),
            "rolling_std": round(float(std), 2),
            "is_outlier": is_outlier,
            "outlier_label": label
        })
    return outliers

class TestAnalyticsOutliers(unittest.TestCase):

    def test_no_data(self):
        self.assertEqual(run_outlier_detection([]), [])

    def test_constant_data_no_outliers(self):
        # When variance is zero, no anomalies should be flagged
        data = [{"date": f"2026-08-{i:02d}", "efficiency": 80.0} for i in range(1, 10)]
        results = run_outlier_detection(data)
        for r in results:
            self.assertFalse(r["is_outlier"])
            self.assertEqual(r["outlier_label"], "Normal")

    def test_spike_outlier_detection(self):
        # Create a series with a major spike at the 8th position
        data = [
            {"date": "2026-08-01", "efficiency": 80.0},
            {"date": "2026-08-02", "efficiency": 81.0},
            {"date": "2026-08-03", "efficiency": 80.5},
            {"date": "2026-08-04", "efficiency": 80.0},
            {"date": "2026-08-05", "efficiency": 81.5},
            {"date": "2026-08-06", "efficiency": 80.8},
            {"date": "2026-08-07", "efficiency": 80.2},
            {"date": "2026-08-08", "efficiency": 95.0}, # Spike anomaly!
        ]
        results = run_outlier_detection(data)
        
        # Check that the 8th day is flagged as a high outlier
        spike_day = results[-1]
        self.assertTrue(spike_day["is_outlier"])
        self.assertEqual(spike_day["outlier_label"], "High Anomaly (Spike)")

        # Normal days should not be outliers
        self.assertFalse(results[0]["is_outlier"])

if __name__ == "__main__":
    unittest.main()
