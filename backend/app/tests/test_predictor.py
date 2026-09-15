import unittest
from datetime import date
from unittest.mock import MagicMock
from app.services.predictor import ProductivityPredictor
from app.schemas.ml import ProductivityRequest
from app.models.prediction import PredictionHistory

class TestProductivityPredictor(unittest.TestCase):

    def test_normalization_and_month_derivation(self):
        # Case 1: Raw dict with 'Sewing', 'Quarter 1', string date
        input_data = {
            "production_date": "2026-08-19",
            "quarter": "Quarter 1",
            "department": "Sewing",
            "day": "monday",
            "team": 8,
            "targeted_productivity": 0.80,
            "smv": 26.5,
            "wip": 900.0,
            "over_time": 3000,
            "incentive": 40,
            "idle_time": 0.0,
            "idle_men": 0,
            "no_of_style_change": 0,
            "no_of_workers": 58
        }
        
        normalized = ProductivityPredictor._to_dict_and_normalize(input_data)
        
        self.assertEqual(normalized["department"], "sweing")
        self.assertEqual(normalized["quarter"], "Quarter1")
        self.assertEqual(normalized["day"], "Monday")
        self.assertEqual(normalized["team"], 8)
        self.assertEqual(normalized["month"], 8)  # Derived from "2026-08-19"
        self.assertEqual(normalized["over_time_per_worker"], 3000 / 58)
        self.assertEqual(normalized["incentive_per_worker"], 40 / 58)

    def test_predict_and_explain(self):
        # Verify predict and explain work without crashes
        input_data = ProductivityRequest(
            production_date=date(2026, 8, 19),
            quarter="Quarter1",
            department="Sewing",
            day="Monday",
            team=8,
            targeted_productivity=0.80,
            smv=26.5,
            wip=900.0,
            over_time=3000,
            incentive=40,
            idle_time=0.0,
            idle_men=0,
            no_of_style_change=0,
            no_of_workers=58
        )
        
        pred = ProductivityPredictor.predict(input_data)
        self.assertTrue(0.0 <= pred <= 1.2)
        
        factors = ProductivityPredictor.explain(input_data)
        self.assertTrue(len(factors) > 0)
        # Check factor format
        for f in factors:
            self.assertIn("name", f)
            self.assertIn("impact", f)
            self.assertIn("label", f)
            self.assertTrue(isinstance(f["impact"], float))

    def test_recommendations(self):
        input_data = {
            "targeted_productivity": 0.80,
            "no_of_workers": 10,  # Low workers warning
            "over_time": 5000,   # High overtime warning
            "incentive": 0,       # Zero incentive warning
            "idle_time": 30.0,    # Idle breakdown warning
            "idle_men": 2,
            "no_of_style_change": 1,
            "wip": 2000.0        # WIP warning
        }
        
        recs = ProductivityPredictor.generate_recommendations(input_data, 0.72)
        
        # Verify specific recommendations were triggered
        self.assertTrue(any("below target" in r for r in recs))
        self.assertTrue(any("Low line staffing" in r for r in recs))
        self.assertTrue(any("High overtime" in r for r in recs))
        self.assertTrue(any("Zero financial incentives" in r for r in recs))
        self.assertTrue(any("Idle bottlenecks" in r for r in recs))
        self.assertTrue(any("Excessive Work-in-Progress" in r for r in recs))

    def test_confidence_calculations(self):
        # Setup mock db
        db_mock = MagicMock()
        
        # Test Case 1: In-distribution input with no historical records in DB
        # Should return baseline 0.925
        db_mock.query().filter().all.return_value = []
        
        input_data = ProductivityRequest(
            production_date=date(2026, 8, 19),
            quarter="Quarter1",
            department="Sewing",
            day="Monday",
            team=8,
            targeted_productivity=0.80,
            smv=26.5,
            wip=900.0,
            over_time=3000,
            incentive=40,
            idle_time=0.0,
            idle_men=0,
            no_of_style_change=0,
            no_of_workers=50
        )
        
        conf = ProductivityPredictor.get_confidence(db_mock, input_data)
        self.assertEqual(conf, 0.925)
        
        # Test Case 2: Out-of-distribution input (e.g. excessive idle_time and tiny worker count)
        # Should reduce confidence by penalties
        ood_input = ProductivityRequest(
            production_date=date(2026, 8, 19),
            quarter="Quarter1",
            department="Sewing",
            day="Monday",
            team=8,
            targeted_productivity=0.80,
            smv=26.5,
            wip=900.0,
            over_time=3000,
            incentive=40,
            idle_time=200.0,  # OOD Penalty 1 (-0.05)
            idle_men=5,
            no_of_style_change=0,
            no_of_workers=2   # OOD Penalty 2 (-0.05)
        )
        
        ood_conf = ProductivityPredictor.get_confidence(db_mock, ood_input)
        self.assertAlmostEqual(ood_conf, 0.925 - 0.10)

        # Test Case 3: Calibration based on historical actuals
        # Create 5 prediction logs with 5% MAE
        history_logs = [
            PredictionHistory(predicted_productivity=0.80, actual_productivity=0.85),
            PredictionHistory(predicted_productivity=0.75, actual_productivity=0.70),
            PredictionHistory(predicted_productivity=0.90, actual_productivity=0.85),
            PredictionHistory(predicted_productivity=0.82, actual_productivity=0.87),
            PredictionHistory(predicted_productivity=0.88, actual_productivity=0.83)
        ]
        
        db_mock.query().filter().all.return_value = history_logs
        
        # MAE is: (0.05 + 0.05 + 0.05 + 0.05 + 0.05) / 5 = 0.05
        # Confidence should be: 1.0 - 0.05 = 0.95
        calib_conf = ProductivityPredictor.get_confidence(db_mock, input_data)
        self.assertAlmostEqual(calib_conf, 0.95)

if __name__ == "__main__":
    unittest.main()
