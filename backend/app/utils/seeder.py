import random
import uuid
from datetime import date, timedelta, datetime, time
from sqlalchemy.orm import Session

from app.models.department import Department
from app.models.designation import Designation
from app.models.worker import Worker
from app.models.attendance import Attendance
from app.models.leave import Leave
from app.models.production_line import ProductionLine
from app.models.line_worker import LineWorker
from app.models.line_machine import LineMachine
from app.models.product import Product
from app.models.order import Order
from app.models.production_order import ProductionOrder
from app.models.production_entry import ProductionEntry
from app.models.machine import Machine
from app.models.machine_breakdown import MachineBreakdown
from app.models.machine_maintenance import MachineMaintenance
from app.models.defect import Defect
from app.models.inventory_item import InventoryItem
from app.models.payroll import Payroll

def seed_all_demo_data(db: Session):
    if db.query(Worker).count() > 0:
        print("Database already seeded with operational data.")
        return

    print("Seeding GarmentOS operational data...")

    # 1. Seed Departments
    depts_data = [
        {"name": "Sewing", "code": "SEW", "desc": "Sewing line assembly and operator stitching.", "manager": "Ranjan Perera", "loc": "Floor 1 - Section A"},
        {"name": "Finishing", "code": "FIN", "desc": "Quality checks, cleaning, pressing, and packaging.", "manager": "Nimali Silva", "loc": "Floor 2 - Section B"},
        {"name": "Cutting", "code": "CUT", "desc": "Pattern lay drawing and fabric cutting.", "manager": "Sunil Jayasekara", "loc": "Floor 1 - Section C"},
        {"name": "Maintenance", "code": "MNT", "desc": "Machinery repair and preventive engineering.", "manager": "Kamal Alwis", "loc": "Basement Section M"},
    ]
    
    depts = {}
    for d in depts_data:
        dept = Department(
            department_name=d["name"],
            department_code=d["code"],
            description=d["desc"],
            manager_name=d["manager"],
            location=d["loc"],
            is_active=True
        )
        db.add(dept)
        db.commit()
        db.refresh(dept)
        depts[d["name"]] = dept

    # 2. Seed Designations
    designations_data = [
        {"name": "Sewing Operator", "code": "SEW_OP", "dept": "Sewing", "salary": 35000.0, "ot": 250.0},
        {"name": "Helper", "code": "HELP", "dept": "Sewing", "salary": 25000.0, "ot": 180.0},
        {"name": "Line Supervisor", "code": "SUP", "dept": "Sewing", "salary": 55000.0, "ot": 350.0},
        {"name": "Ironer", "code": "IRON", "dept": "Finishing", "salary": 28000.0, "ot": 200.0},
        {"name": "Quality Inspector", "code": "QC", "dept": "Finishing", "salary": 42000.0, "ot": 300.0},
        {"name": "Cutter", "code": "CUT_OP", "dept": "Cutting", "salary": 38000.0, "ot": 270.0},
        {"name": "Maintenance Mechanic", "code": "MECH", "dept": "Maintenance", "salary": 45000.0, "ot": 320.0},
    ]

    desigs = {}
    for des in designations_data:
        dept_obj = depts[des["dept"]]
        designation = Designation(
            designation_name=des["name"],
            designation_code=des["code"],
            department_id=dept_obj.department_id,
            basic_salary=des["salary"],
            overtime_rate=des["ot"],
            is_active=True
        )
        db.add(designation)
        db.commit()
        db.refresh(designation)
        desigs[des["name"]] = designation

    # 3. Seed Workers (30 realistic worker profiles)
    first_names = ["Aruni", "Chathura", "Dilani", "Eranga", "Gayatri", "Harsha", "Ishara", "Janaka", "Kusal", "Lakmali", 
                   "Manoj", "Nilanthi", "Oshada", "Priyanka", "Ruwan", "Sajith", "Tharanga", "Udaya", "Vajira", "Wathsala",
                   "Yuresh", "Zakir", "Bandara", "Fernando", "Kumara", "Perera", "Silva", "Jayawardena", "Senanayake", "Ranasinghe"]
    last_names = ["Premasiri", "Gunasekara", "Herath", "Karunaratne", "Liyanage", "Rathnayake", "Samarasinghe", "Wijesinghe", 
                  "Abeykoon", "Dissanayake", "Edirisinghe", "Goonetilleke", "Jayasinghe", "Madurasinghe", "Rajapakse", "Senaratne",
                  "Tennakoon", "Wickramasinghe", "Alwis", "Balasuriya", "Cooray", "De Silva", "Fonseka", "Guruge", "Hettiarachchi"]

    workers = []
    today = date.today()
    
    # Create 4 Supervisors first
    supervisors = []
    for i in range(4):
        sup_fn = first_names[20 + i]
        sup_ln = last_names[i]
        emp_no = f"EMP-SUP-{100 + i}"
        sup_worker = Worker(
            employee_no=emp_no,
            first_name=sup_fn,
            last_name=sup_ln,
            gender=random.choice(["Male", "Female"]),
            date_of_birth=today - timedelta(days=random.randint(10000, 18000)),
            phone=f"+9477{random.randint(1000000, 9999999)}",
            email=f"{sup_fn.lower()}.{sup_ln.lower()}@garmentos.com",
            address=f"Colombo Rd, Kelaniya, Sri Lanka",
            department_id=depts["Sewing"].department_id,
            department="Sewing",
            designation_id=desigs["Line Supervisor"].designation_id,
            designation="Line Supervisor",
            salary=55000.0,
            join_date=today - timedelta(days=random.randint(500, 1500)),
            status="Active"
        )
        db.add(sup_worker)
        supervisors.append(sup_worker)
    
    db.commit()

    # Create remaining operators and helpers
    for i in range(26):
        fn = first_names[i]
        ln = last_names[random.randint(0, len(last_names)-1)]
        emp_no = f"EMP-OP-{100 + i}"
        
        # Distribute designations
        if i < 15:
            des_name = "Sewing Operator"
            dept_name = "Sewing"
            sal = 35000.0
        elif i < 20:
            des_name = "Helper"
            dept_name = "Sewing"
            sal = 25000.0
        elif i < 23:
            des_name = "Ironer"
            dept_name = "Finishing"
            sal = 28000.0
        elif i < 25:
            des_name = "Quality Inspector"
            dept_name = "Finishing"
            sal = 42000.0
        else:
            des_name = "Maintenance Mechanic"
            dept_name = "Maintenance"
            sal = 45000.0

        worker = Worker(
            employee_no=emp_no,
            first_name=fn,
            last_name=ln,
            gender=random.choice(["Male", "Female"]),
            date_of_birth=today - timedelta(days=random.randint(7000, 16000)),
            phone=f"+9477{random.randint(1000000, 9999999)}",
            email=f"{fn.lower()}.{ln.lower()}@garmentos.com",
            address=f"Main St, Kaduwela, Sri Lanka",
            department_id=depts[dept_name].department_id,
            department=dept_name,
            designation_id=desigs[des_name].designation_id,
            designation=des_name,
            salary=sal,
            join_date=today - timedelta(days=random.randint(100, 1000)),
            status="Active"
        )
        db.add(worker)
        workers.append(worker)

    db.commit()

    # Combine supervisors and workers
    all_workers = supervisors + workers

    # 4. Seed Attendance (Last 15 days including today, excluding Sundays)
    print("Seeding daily attendance logs...")
    attendance_days = []
    current_day = today - timedelta(days=15)
    while current_day <= today:
        if current_day.weekday() != 6:  # Skip Sunday
            attendance_days.append(current_day)
        current_day += timedelta(days=1)

    for day in attendance_days:
        for w in all_workers:
            # 94% present rate, rest absent or sick
            att_rand = random.random()
            if att_rand < 0.94:
                status = "Present"
                check_in_time = time(7, random.randint(45, 59))
                check_out_time = time(17, random.randint(0, 30))
                # Add overtime hours randomly (mostly for Sewing operators)
                overtime = 0.0
                if w.designation == "Sewing Operator" and random.random() < 0.4:
                    overtime = float(random.choice([1.0, 1.5, 2.0, 3.0]))
            elif att_rand < 0.98:
                status = "Leave"
                check_in_time = None
                check_out_time = None
                overtime = 0.0
            else:
                status = "Absent"
                check_in_time = None
                check_out_time = None
                overtime = 0.0

            attendance = Attendance(
                worker_id=w.worker_id,
                date=day,
                status=status,
                check_in=check_in_time,
                check_out=check_out_time,
                overtime_hours=overtime
            )
            db.add(attendance)
    db.commit()

    # 5. Seed Leaves
    print("Seeding leave request records...")
    leave_types = ["Casual", "Medical", "Annual"]
    for i in range(5):
        w = random.choice(all_workers)
        start = today + timedelta(days=random.randint(1, 10))
        end = start + timedelta(days=random.randint(1, 4))
        tot_days = (end - start).days + 1
        leave = Leave(
            worker_id=w.worker_id,
            leave_type=random.choice(leave_types),
            start_date=start,
            end_date=end,
            total_days=tot_days,
            reason="Family business or personal errand",
            status=random.choice(["Pending", "Approved", "Rejected"])
        )
        db.add(leave)
    db.commit()

    # 6. Seed Products
    print("Seeding product catalogues...")
    products_list = [
        {"code": "PROD-JEAN", "name": "Classic Fit Denim Jeans", "type": "Jeans"},
        {"code": "PROD-TSHIRT", "name": "Crew Neck Cotton T-Shirt", "type": "T-Shirt"},
        {"code": "PROD-JACKET", "name": "Hooded Winter Parka Jacket", "type": "Jacket"},
        {"code": "PROD-SHIRT", "name": "Formal Button-Down Long Sleeve Shirt", "type": "Shirt"},
    ]
    products = {}
    for p in products_list:
        product = Product(
            product_code=p["code"],
            product_name=p["name"],
            product_type=p["type"],
            is_active=True,
            created_at=datetime.now()
        )
        if hasattr(Product, "smv"):
            setattr(product, "smv", 22.0)
        db.add(product)
        db.commit()
        db.refresh(product)
        products[p["type"]] = product

    # 7. Seed Customer Sales Orders (Nike, Levis, Zara, Adidas)
    print("Seeding customer sales orders...")
    buyers = [
        {"name": "Nike Inc.", "style": "NK-TEE-01", "type": "T-Shirt", "qty": 8000, "deadline": 25},
        {"name": "Levi Strauss & Co.", "style": "LV-DENIM-501", "type": "Jeans", "qty": 12000, "deadline": 30},
        {"name": "Zara (Inditex)", "style": "ZR-JKT-09", "type": "Jacket", "qty": 4000, "deadline": 20},
        {"name": "Adidas AG", "style": "AD-SHIRT-02", "type": "Shirt", "qty": 6000, "deadline": 15},
    ]

    orders = {}
    for b in buyers:
        ord_obj = Order(
            buyer_name=b["name"],
            style_code=b["style"],
            product_type=b["type"],
            total_qty=b["qty"],
            produced_qty=int(b["qty"] * random.choice([0.1, 0.25, 0.40])),
            deadline=today + timedelta(days=b["deadline"]),
            status="in-progress",
            created_at=datetime.now()
        )
        db.add(ord_obj)
        db.commit()
        db.refresh(ord_obj)
        orders[b["type"]] = ord_obj

    # 8. Seed Production Lines (Lines 1 to 4)
    print("Seeding production assembly lines...")
    lines = []
    for i in range(4):
        sup = supervisors[i]
        line = ProductionLine(
            id=i + 1,
            line_name=f"Line 0{i + 1}",
            department_id=depts["Sewing"].department_id,
            supervisor_id=sup.worker_id,
            capacity=500 - (i * 30),
            shift="Morning",
            current_order_id=list(orders.values())[i].id,
            status="active"
        )
        db.add(line)
        lines.append(line)
    db.commit()

    # 9. Link Line Workers (Line assignments)
    print("Seeding line workers mappings...")
    sew_operators = [w for w in all_workers if w.designation in ["Sewing Operator", "Helper"]]
    for idx, op in enumerate(sew_operators):
        line_num = (idx % 4) + 1
        line_worker = LineWorker(
            line_id=line_num,
            worker_id=op.worker_id,
            assigned_date=today
        )
        db.add(line_worker)
    db.commit()

    # 10. Seed Production Orders
    print("Seeding production orders...")
    prod_orders = []
    for idx, (p_type, ord_obj) in enumerate(orders.items()):
        po = ProductionOrder(
            production_number=f"PO-2026-{(idx+1):03d}",
            customer_order_id=ord_obj.id,
            product_id=products[p_type].id,
            quantity=ord_obj.total_qty,
            planned_start=today - timedelta(days=12),
            planned_end=ord_obj.deadline,
            actual_start=today - timedelta(days=10),
            status="In Progress",
            priority=random.choice(["Medium", "High"]),
            created_at=datetime.now()
        )
        db.add(po)
        prod_orders.append(po)
    db.commit()

    # 11. Seed Production Entries (Last 12 days outputs to build daily trends)
    print("Seeding daily output production entries...")
    production_days = attendance_days[-12:]
    for day in production_days:
        for idx, line in enumerate(lines):
            # Target output
            target = line.capacity
            # Completed is close to target
            completed = int(target * random.uniform(0.82, 0.98))
            reworked = int(completed * random.uniform(0.01, 0.05))
            rejected = int(completed * random.uniform(0.002, 0.01))
            efficiency = round((completed / target) * 100.0, 1)

            entry = ProductionEntry(
                production_order_id=prod_orders[idx].id,
                production_line_id=line.id,
                date=day,
                target=target,
                completed=completed,
                reworked=reworked,
                rejected=rejected,
                efficiency=efficiency
            )
            db.add(entry)
    db.commit()

    # 12. Seed Machines (JUKI stitching, Eastman cutting, Brother buttoning)
    print("Seeding machinery assets...")
    machines_data = [
        {"code": "MC-001", "name": "JUKI Lockstitch Machine DDL-9000", "type": "Sewing"},
        {"code": "MC-002", "name": "JUKI Overlock Machine MO-6800", "type": "Sewing"},
        {"code": "MC-003", "name": "Eastman Fabric Cutting Machine", "type": "Cutting"},
        {"code": "MC-004", "name": "Brother Buttonhole Machine HE-800B", "type": "Buttoning"},
        {"code": "MC-005", "name": "JUKI Heavy Duty Cylinder Bed", "type": "Sewing"},
        {"code": "MC-006", "name": "JUKI Computerized Lockstitch Machine", "type": "Sewing"},
    ]
    machines = []
    for idx, m_data in enumerate(machines_data):
        m = Machine(
            machine_code=m_data["code"],
            machine_name=m_data["name"],
            machine_type=m_data["type"],
            status="Breakdown" if m_data["code"] == "MC-002" else "Active",
            created_at=datetime.now()
        )
        db.add(m)
        machines.append(m)
    db.commit()

    # Link machines to Lines
    for idx, m in enumerate(machines):
        if m.machine_type == "Sewing":
            line_num = (idx % 4) + 1
            line_machine = LineMachine(
                line_id=line_num,
                machine_id=m.id
            )
            db.add(line_machine)
    db.commit()

    # 13. Seed Machine Breakdowns
    print("Seeding machine breakdown alerts...")
    broken_juki = [m for m in machines if m.machine_code == "MC-002"][0]
    breakdown = MachineBreakdown(
        machine_id=broken_juki.id,
        breakdown_date=today,
        problem="Overlock sewing needle bar driver jammed. Motor overheating.",
        repair_cost=150.0,
        downtime=3.5,
        resolved_date=None
    )
    db.add(breakdown)
    db.commit()

    # 14. Seed Quality Defects
    print("Seeding quality defect entries...")
    defect_types = ["Stitch Gap", "Broken Stitch", "Oil Mark", "Loose Thread", "Skipped Stitch"]
    for idx in range(12):
        d_type = random.choice(defect_types)
        line_num = (idx % 4) + 1
        qty = random.randint(3, 20)
        
        defect = Defect(
            production_order_id=prod_orders[idx % 4].id,
            worker_id=all_workers[idx + 4].worker_id, # skip supervisors
            machine_id=random.choice(machines).id,
            line_id=line_num,
            defect_type=d_type,
            quantity=qty,
            severity="Critical" if qty > 15 else random.choice(["Medium", "High"]),
            status="Open" if idx % 3 == 0 else "Reworked",
            root_cause="Needle Heat" if d_type == "Stitch Gap" else "Thread tension mismatch",
            remarks="Identified during hourly QC auditing.",
            created_at=datetime.now()
        )
        db.add(defect)
    db.commit()

    # 15. Seed Inventory Items (with 3 low stock alerts)
    print("Seeding warehouse inventory items...")
    inventory_items = [
        {"code": "INV-THRD-01", "name": "White Polyester Sewing Thread #40", "cat": "Thread", "stock": 420, "min": 500, "price": 4.5, "wh": "Aisle A"},
        {"code": "INV-NEEDLE-09", "name": "Singer Sewing Needles Size 14/90", "cat": "Needles", "stock": 80, "min": 200, "price": 12.0, "wh": "Drawer C"},
        {"code": "INV-DENIM-01", "name": "Raw Blue Denim Fabric 12oz", "cat": "Fabric", "stock": 1500, "min": 1000, "price": 25.0, "wh": "Rack 3"},
        {"code": "INV-BUTTON-12", "name": "Metal Rivet Buttons 15mm", "cat": "Buttons", "stock": 3500, "min": 2000, "price": 0.5, "wh": "Bin B"},
        {"code": "INV-ZIP-05", "name": "YKK Brass Zippers 15cm", "cat": "Zippers", "stock": 450, "min": 800, "price": 1.8, "wh": "Drawer F"},
    ]

    for item in inventory_items:
        inv = InventoryItem(
            item_code=item["code"],
            item_name=item["name"],
            category_id=item["cat"],
            current_stock=item["stock"],
            minimum_stock=item["min"],
            unit="rolls" if item["cat"] == "Fabric" else "units",
            cost_price=item["price"],
            warehouse_id=item["wh"],
            is_active=True
        )
        db.add(inv)
    db.commit()

    # 16. Seed Payroll (Current month incentives)
    print("Seeding monthly payroll records...")
    current_month_str = today.strftime("%Y-%m")
    for w in all_workers:
        basic = float(w.salary)
        inc = float(random.randint(15, 45) * 100)
        ot_pay = float(random.randint(0, 10) * 300)
        gross = basic + inc + ot_pay
        epf_ee = gross * 0.08
        epf_er = gross * 0.12
        etf_val = gross * 0.03
        net_pay = gross - epf_ee
        
        payroll = Payroll(
            worker_id=w.worker_id,
            month=current_month_str,
            basic=basic,
            incentive=inc,
            overtime_pay=ot_pay,
            epf_employee=epf_ee,
            epf_employer=epf_er,
            etf=etf_val,
            gross=gross,
            net=net_pay,
            status="paid",
            paid_date=today
        )
        db.add(payroll)
    db.commit()

    print("GarmentOS operational data seeded successfully!")
