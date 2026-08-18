from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc
from uuid import UUID
from datetime import date, datetime
from typing import List, Optional
from app.models.product import Product
from app.models.machine import Machine
from app.models.machine_maintenance import MachineMaintenance
from app.models.machine_breakdown import MachineBreakdown
from app.models.production_line import ProductionLine
from app.models.line_worker import LineWorker
from app.models.line_machine import LineMachine
from app.models.production_order import ProductionOrder
from app.models.production_entry import ProductionEntry
from app.models.defect import Defect
from app.models.worker import Worker
from app.schemas.production import (
    ProductCreate, MachineCreate, MachineMaintenanceCreate,
    MachineBreakdownCreate, ProductionLineCreate, ProductionOrderCreate,
    ProductionEntryCreate, DefectCreate
)

# --- Product CRUD ---
def get_products(db: Session, skip: int = 0, limit: int = 100):
    return db.query(Product).filter(Product.is_active == True).offset(skip).limit(limit).all()

def create_product(db: Session, schema: ProductCreate):
    db_prod = Product(**schema.model_dump())
    db.add(db_prod)
    db.commit()
    db.refresh(db_prod)
    return db_prod

# --- Machine CRUD ---
# --- Machine CRUD ---
def get_machines(db: Session, status: Optional[str] = None, skip: int = 0, limit: int = 100):
    query = db.query(Machine)
    if status:
        query = query.filter(Machine.status == status)
    machines = query.offset(skip).limit(limit).all()
    
    # Dynamically attach fields for Pydantic serialization
    from app.models.line_machine import LineMachine
    for m in machines:
        m.category = m.machine_type
        m.brand = None
        m.purchase_date = None
        m.warranty_expiry = None
        
        lm = db.query(LineMachine).filter(LineMachine.machine_id == m.id).first()
        m.line_id = lm.line_id if lm else None
        m.department_id = None
    return machines

def get_machine(db: Session, machine_id: UUID):
    m = db.query(Machine).filter(Machine.id == machine_id).first()
    if m:
        from app.models.line_machine import LineMachine
        m.category = m.machine_type
        m.brand = None
        m.purchase_date = None
        m.warranty_expiry = None
        lm = db.query(LineMachine).filter(LineMachine.machine_id == m.id).first()
        m.line_id = lm.line_id if lm else None
        m.department_id = None
    return m

def create_machine(db: Session, schema: MachineCreate):
    dump = schema.model_dump()
    db_mach = Machine(
        machine_code=dump.get("machine_code"),
        machine_name=dump.get("machine_name"),
        machine_type=dump.get("category") or "Sewing",
        status=dump.get("status") or "Active"
    )
    db.add(db_mach)
    db.commit()
    db.refresh(db_mach)
    
    # Assign to line if line_id is specified
    line_id = dump.get("line_id")
    if line_id is not None:
        from app.models.line_machine import LineMachine
        lm = LineMachine(line_id=line_id, machine_id=db_mach.id)
        db.add(lm)
        db.commit()
        
    db_mach.category = db_mach.machine_type
    db_mach.brand = None
    db_mach.purchase_date = None
    db_mach.warranty_expiry = None
    db_mach.line_id = line_id
    db_mach.department_id = None
    return db_mach

def update_machine(db: Session, machine_id: UUID, update_data: dict):
    db_mach = get_machine(db, machine_id)
    if not db_mach:
        return None
    
    # Filter keys matching Machine attributes
    db_mach.machine_code = update_data.get("machine_code") or db_mach.machine_code
    db_mach.machine_name = update_data.get("machine_name") or db_mach.machine_name
    db_mach.machine_type = update_data.get("category") or db_mach.machine_type
    db_mach.status = update_data.get("status") or db_mach.status
    
    db.commit()
    db.refresh(db_mach)
    
    # Update line assignment
    line_id = update_data.get("line_id")
    from app.models.line_machine import LineMachine
    if line_id is not None:
        # Delete existing line assignment and insert new one
        db.query(LineMachine).filter(LineMachine.machine_id == db_mach.id).delete()
        lm = LineMachine(line_id=line_id, machine_id=db_mach.id)
        db.add(lm)
        db.commit()
        
    db_mach.category = db_mach.machine_type
    db_mach.brand = None
    db_mach.purchase_date = None
    db_mach.warranty_expiry = None
    db_mach.line_id = line_id
    db_mach.department_id = None
    return db_mach

def delete_machine(db: Session, machine_id: UUID):
    db_mach = get_machine(db, machine_id)
    if db_mach:
        db.delete(db_mach)
        db.commit()
        return True
    return False

# Machine Maintenance logs
def get_machine_maintenances(db: Session, machine_id: UUID):
    return db.query(MachineMaintenance).filter(MachineMaintenance.machine_id == machine_id).order_by(MachineMaintenance.maintenance_date.desc()).all()

def create_machine_maintenance(db: Session, machine_id: UUID, schema: MachineMaintenanceCreate):
    db_maint = MachineMaintenance(machine_id=machine_id, **schema.model_dump())
    db.add(db_maint)
    
    # Also update machine status if next maintenance scheduled or log maintenance costs
    db_mach = get_machine(db, machine_id)
    if db_mach:
        db_mach.status = "Maintenance"
    
    db.commit()
    db.refresh(db_maint)
    return db_maint

# Machine Breakdown logs
def get_machine_breakdowns(db: Session, machine_id: UUID):
    return db.query(MachineBreakdown).filter(MachineBreakdown.machine_id == machine_id).order_by(MachineBreakdown.breakdown_date.desc()).all()

def create_machine_breakdown(db: Session, machine_id: UUID, schema: MachineBreakdownCreate):
    db_bk = MachineBreakdown(machine_id=machine_id, **schema.model_dump())
    db.add(db_bk)
    
    # Also update machine status to Breakdown
    db_mach = get_machine(db, machine_id)
    if db_mach:
        db_mach.status = "Breakdown"
        
    db.commit()
    db.refresh(db_bk)
    return db_bk

# --- ProductionLine CRUD ---
def get_production_lines(db: Session):
    lines = db.query(ProductionLine).all()
    # Populate stats dynamically
    res = []
    for line in lines:
        worker_count = db.query(LineWorker).filter(LineWorker.line_id == line.id).count()
        machine_count = db.query(LineMachine).filter(LineMachine.line_id == line.id).count()
        
        # Calculate live efficiency from today's production entries
        today = date.today()
        entries = db.query(ProductionEntry).filter(
            and_(ProductionEntry.production_line_id == line.id, ProductionEntry.date == today)
        ).all()
        avg_eff = sum(e.efficiency for e in entries) / len(entries) if entries else 0.0
        
        line_res = {
            "id": line.id,
            "line_name": line.line_name,
            "department_id": line.department_id,
            "supervisor_id": line.supervisor_id,
            "capacity": line.capacity,
            "shift": line.shift,
            "status": line.status,
            "worker_count": worker_count,
            "machine_count": machine_count,
            "live_efficiency": round(avg_eff, 1)
        }
        res.append(line_res)
    return res

def create_production_line(db: Session, schema: ProductionLineCreate):
    db_line = ProductionLine(**schema.model_dump())
    db.add(db_line)
    db.commit()
    db.refresh(db_line)
    return db_line

def update_production_line(db: Session, line_id: int, update_data: dict):
    db_line = db.query(ProductionLine).filter(ProductionLine.id == line_id).first()
    if not db_line:
        return None
    for k, v in update_data.items():
        setattr(db_line, k, v)
    db.commit()
    db.refresh(db_line)
    return db_line

def delete_production_line(db: Session, line_id: int):
    db_line = db.query(ProductionLine).filter(ProductionLine.id == line_id).first()
    if db_line:
        db.delete(db_line)
        db.commit()
        return True
    return False

# Assign Worker
def assign_worker_to_line(db: Session, line_id: int, worker_id: int):
    # Check if worker is already assigned elsewhere
    existing = db.query(LineWorker).filter(LineWorker.worker_id == worker_id).first()
    if existing:
        # Move worker to new line
        existing.line_id = line_id
        db.commit()
        db.refresh(existing)
        return existing
        
    db_lw = LineWorker(line_id=line_id, worker_id=worker_id)
    db.add(db_lw)
    db.commit()
    db.refresh(db_lw)
    return db_lw

def remove_worker_from_line(db: Session, line_id: int, worker_id: int):
    db_lw = db.query(LineWorker).filter(and_(LineWorker.line_id == line_id, LineWorker.worker_id == worker_id)).first()
    if db_lw:
        db.delete(db_lw)
        db.commit()
        return True
    return False

# Assign Machine
def assign_machine_to_line(db: Session, line_id: int, machine_id: UUID):
    # Check if already assigned
    existing = db.query(LineMachine).filter(LineMachine.machine_id == machine_id).first()
    if existing:
        existing.line_id = line_id
        db.commit()
        db.refresh(existing)
        return existing
        
    db_lm = LineMachine(line_id=line_id, machine_id=machine_id)
    db.add(db_lm)
    
    # Also update machine line allocation status
    db_mach = get_machine(db, machine_id)
    if db_mach:
        db_mach.line_id = line_id
        db_mach.status = "Running"
        
    db.commit()
    db.refresh(db_lm)
    return db_lm

def remove_machine_from_line(db: Session, line_id: int, machine_id: UUID):
    db_lm = db.query(LineMachine).filter(and_(LineMachine.line_id == line_id, LineMachine.machine_id == machine_id)).first()
    if db_lm:
        db.delete(db_lm)
        
        # Reset machine status
        db_mach = get_machine(db, machine_id)
        if db_mach:
            db_mach.line_id = None
            db_mach.status = "Available"
            
        db.commit()
        return True
    return False

# --- ProductionOrder CRUD ---
def get_production_orders(db: Session, status: Optional[str] = None):
    query = db.query(ProductionOrder)
    if status:
        query = query.filter(ProductionOrder.status == status)
    return query.order_by(ProductionOrder.created_at.desc()).all()

def get_production_order(db: Session, po_id: UUID):
    return db.query(ProductionOrder).filter(ProductionOrder.id == po_id).first()

def create_production_order(db: Session, schema: ProductionOrderCreate, user_id: Optional[UUID] = None):
    # Generate unique production number
    count = db.query(ProductionOrder).count()
    po_number = f"PO{(count + 15):05d}"
    
    db_po = ProductionOrder(
        production_number=po_number,
        created_by=user_id,
        **schema.model_dump()
    )
    db.add(db_po)
    db.commit()
    db.refresh(db_po)
    return db_po

def update_production_order(db: Session, po_id: UUID, update_data: dict):
    db_po = get_production_order(db, po_id)
    if not db_po:
        return None
    for k, v in update_data.items():
        setattr(db_po, k, v)
    db.commit()
    db.refresh(db_po)
    return db_po

def delete_production_order(db: Session, po_id: UUID):
    db_po = get_production_order(db, po_id)
    if db_po:
        db.delete(db_po)
        db.commit()
        return True
    return False

# --- ProductionEntry CRUD ---
def get_production_entries(db: Session, po_id: UUID):
    return db.query(ProductionEntry).filter(ProductionEntry.production_order_id == po_id).order_by(ProductionEntry.date.desc()).all()

def create_production_entry(db: Session, schema: ProductionEntryCreate):
    # Calculate efficiency
    efficiency = 0.0
    if schema.target > 0:
        efficiency = (schema.completed / schema.target) * 100.0

    db_entry = ProductionEntry(
        efficiency=round(efficiency, 2),
        **schema.model_dump()
    )
    db.add(db_entry)
    
    # Auto update production order status and dates
    db_po = get_production_order(db, schema.production_order_id)
    if db_po:
        if db_po.status == "Planning" or db_po.status == "Material Ready":
            db_po.status = "In Progress"
            db_po.actual_start = schema.date
        
        # Sum up all completed quantities
        total_completed = db.query(func.sum(ProductionEntry.completed)).filter(
            ProductionEntry.production_order_id == schema.production_order_id
        ).scalar() or 0
        total_completed += schema.completed
        
        if total_completed >= db_po.quantity:
            db_po.status = "Completed"
            db_po.actual_end = schema.date
            
    db.commit()
    db.refresh(db_entry)
    return db_entry

# --- Defect CRUD ---
def get_defects(db: Session, skip: int = 0, limit: int = 100):
    return db.query(Defect).order_by(Defect.created_at.desc()).offset(skip).limit(limit).all()

def get_defect(db: Session, defect_id: UUID):
    return db.query(Defect).filter(Defect.id == defect_id).first()

def create_defect(db: Session, schema: DefectCreate):
    db_defect = Defect(**schema.model_dump())
    db.add(db_defect)
    db.commit()
    db.refresh(db_defect)
    return db_defect

def update_defect(db: Session, defect_id: UUID, update_data: dict):
    db_defect = get_defect(db, defect_id)
    if not db_defect:
        return None
    for k, v in update_data.items():
        setattr(db_defect, k, v)
    db.commit()
    db.refresh(db_defect)
    return db_defect

def delete_defect(db: Session, defect_id: UUID):
    db_defect = get_defect(db, defect_id)
    if db_defect:
        db.delete(db_defect)
        db.commit()
        return True
    return False

# --- Defect Reports & Dashboard Analytical helpers ---
def get_defect_analytics(db: Session):
    # Top defective workers
    top_workers = db.query(
        Worker.first_name, Worker.last_name, func.sum(Defect.quantity).label("total_defects")
    ).join(Defect, Worker.worker_id == Defect.worker_id).group_by(Worker.worker_id).order_by(desc("total_defects")).limit(5).all()
    
    # Top defective machines
    top_machines = db.query(
        Machine.machine_code, Machine.machine_name, func.sum(Defect.quantity).label("total_defects")
    ).join(Defect, Machine.id == Defect.machine_id).group_by(Machine.id).order_by(desc("total_defects")).limit(5).all()

    # Top defective lines
    top_lines = db.query(
        ProductionLine.line_name, func.sum(Defect.quantity).label("total_defects")
    ).join(Defect, ProductionLine.id == Defect.line_id).group_by(ProductionLine.id).order_by(desc("total_defects")).limit(5).all()

    # Top defect types
    top_types = db.query(
        Defect.defect_type, func.sum(Defect.quantity).label("total_defects")
    ).group_by(Defect.defect_type).order_by(desc("total_defects")).limit(5).all()

    # Monthly defect trends
    monthly = db.query(
        func.to_char(Defect.created_at, 'YYYY-MM').label("month"),
        func.sum(Defect.quantity).label("defects_count")
    ).group_by("month").order_by("month").all()

    return {
        "top_workers": [{"name": f"{w[0]} {w[1]}", "qty": int(w[2])} for w in top_workers],
        "top_machines": [{"code": m[0], "name": m[1], "qty": int(m[2])} for m in top_machines],
        "top_lines": [{"name": l[0], "qty": int(l[1])} for l in top_lines],
        "top_types": [{"type": t[0], "qty": int(t[1])} for t in top_types],
        "monthly_trends": [{"month": m[0], "qty": int(m[1])} for m in monthly]
    }

# --- Dashboard & Reports Queries ---
def get_production_dashboard(db: Session):
    today = date.today()
    
    # Today's entries
    today_entries = db.query(ProductionEntry).filter(ProductionEntry.date == today).all()
    today_target = sum(e.target for e in today_entries)
    completed_qty = sum(e.completed for e in today_entries)
    
    remaining_qty = max(0, today_target - completed_qty)
    efficiency = (completed_qty / today_target * 100) if today_target > 0 else 0.0

    # Delayed orders (Planning or In Progress, and deadline has passed)
    delayed_count = db.query(ProductionOrder).filter(
        and_(
            ProductionOrder.status.in_(["Planning", "Material Ready", "In Progress", "Paused"]),
            ProductionOrder.planned_end < today
        )
    ).count()

    return {
        "today_target": today_target,
        "completed_qty": completed_qty,
        "remaining_qty": remaining_qty,
        "efficiency": round(efficiency, 1),
        "delayed_orders_count": delayed_count
    }

def get_machine_dashboard(db: Session):
    # Machine counts by status
    running = db.query(Machine).filter(Machine.status == "Running").count()
    idle = db.query(Machine).filter(Machine.status == "Active").count() # Active is Available/Idle
    maintenance = db.query(Machine).filter(Machine.status == "Maintenance").count()
    breakdown = db.query(Machine).filter(Machine.status == "Breakdown").count()

    # Breakdowns this month
    today = date.today()
    start_of_month = date(today.year, today.month, 1)
    breakdowns_month = db.query(MachineBreakdown).filter(MachineBreakdown.breakdown_date >= start_of_month).count()

    # Maintenance costs this month
    maint_cost = db.query(func.sum(MachineMaintenance.cost)).filter(MachineMaintenance.maintenance_date >= start_of_month).scalar() or 0.0

    # Utilization % = running / total
    total = db.query(Machine).count()
    util_pct = (running / total * 100) if total > 0 else 0.0

    return {
        "running_machines": running,
        "idle_machines": idle,
        "maintenance_machines": maintenance + breakdown,
        "breakdowns_this_month": breakdowns_month,
        "utilization_pct": round(util_pct, 1),
        "maintenance_cost": float(maint_cost)
    }

def get_production_reports(db: Session):
    # Get overall stats grouped by production line
    line_stats = db.query(
        ProductionLine.line_name,
        func.sum(ProductionEntry.target).label("target"),
        func.sum(ProductionEntry.completed).label("completed"),
        func.sum(ProductionEntry.reworked).label("reworked"),
        func.sum(ProductionEntry.rejected).label("rejected")
    ).join(ProductionEntry, ProductionLine.id == ProductionEntry.production_line_id).group_by(ProductionLine.id).all()

    # Get overall stats grouped by Product
    product_stats = db.query(
        Product.product_name,
        func.sum(ProductionOrder.quantity).label("target"),
        func.sum(ProductionEntry.completed).label("completed")
    ).select_from(Product).join(ProductionOrder, Product.id == ProductionOrder.product_id).join(ProductionEntry, ProductionOrder.id == ProductionEntry.production_order_id).group_by(Product.id).all()

    return {
        "line_performance": [
            {
                "line_name": l[0],
                "target": int(l[1] or 0),
                "completed": int(l[2] or 0),
                "reworked": int(l[3] or 0),
                "rejected": int(l[4] or 0),
                "efficiency": round((l[2] or 0) / (l[1] or 1) * 100, 1)
            } for l in line_stats
        ],
        "product_performance": [
            {
                "product_name": p[0],
                "target": int(p[1] or 0),
                "completed": int(p[2] or 0),
                "completion_pct": round((p[2] or 0) / (p[1] or 1) * 100, 1)
            } for p in product_stats
        ]
    }
