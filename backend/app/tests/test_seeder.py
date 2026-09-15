import unittest
from datetime import date, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.database import Base
from app.utils.seeder import seed_all_demo_data
from app.models.worker import Worker
from app.models.attendance import Attendance
from app.models.production_line import ProductionLine
from app.models.product import Product
from app.models.order import Order
from app.models.production_order import ProductionOrder
from app.models.production_entry import ProductionEntry
from app.models.machine import Machine
from app.models.defect import Defect
from app.models.inventory_item import InventoryItem

class TestSeeder(unittest.TestCase):

    def test_seeding_process(self):
        today = date.today()
        # Create an in-memory SQLite database for testing
        engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(bind=engine)
        TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
        
        db = TestingSessionLocal()
        try:
            # First seed check
            self.assertEqual(db.query(Worker).count(), 0)
            
            # Seed the database
            seed_all_demo_data(db)
            
            # Verify tables are populated
            self.assertGreater(db.query(Worker).count(), 0, "Workers should be populated")
            self.assertGreater(db.query(Attendance).count(), 0, "Attendance logs should be populated")
            self.assertGreater(db.query(Product).count(), 0, "Products should be populated")
            self.assertGreater(db.query(Order).count(), 0, "Customer orders should be populated")
            self.assertGreater(db.query(ProductionLine).count(), 0, "Production lines should be populated")
            self.assertGreater(db.query(ProductionOrder).count(), 0, "Production orders should be populated")
            self.assertGreater(db.query(ProductionEntry).count(), 0, "Production entries should be populated")
            self.assertGreater(db.query(Machine).count(), 0, "Machines should be populated")
            self.assertGreater(db.query(Defect).count(), 0, "Defects should be populated")
            self.assertGreater(db.query(InventoryItem).count(), 0, "Inventory items should be populated")
            
            # Run second time: should not duplicate data
            worker_count_1 = db.query(Worker).count()
            seed_all_demo_data(db)
            worker_count_2 = db.query(Worker).count()
            self.assertEqual(worker_count_1, worker_count_2, "Seeder should skip if data is already present")
            
            # Verify analytics attendance-heatmap calculations
            from app.routers.analytics import get_attendance_heatmap
            heatmap = get_attendance_heatmap(
                from_date=today - timedelta(days=30),
                to_date=today + timedelta(days=30),
                db=db,
                current_user=None
            )
            self.assertGreater(len(heatmap), 0, "Heatmap data should be computed from seeded attendance")
            for row in heatmap:
                self.assertIn("dept", row)
                self.assertIn("Mon", row)
                self.assertIn("Fri", row)
                self.assertGreaterEqual(row["Mon"], 0.0)
                self.assertLessEqual(row["Mon"], 100.0)
            
        finally:
            db.close()

if __name__ == "__main__":
    unittest.main()
