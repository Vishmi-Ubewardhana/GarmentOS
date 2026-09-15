from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc, case
from datetime import date, timedelta
from typing import List, Optional

from app.database import get_db
from app.auth.deps import RoleChecker
from app.models.user import User
from app.models.worker import Worker
from app.models.attendance import Attendance
from app.models.inventory_item import InventoryItem
from app.models.purchase_order import PurchaseOrder
from app.models.production_line import ProductionLine
from app.models.production_order import ProductionOrder
from app.models.production_entry import ProductionEntry
from app.models.defect import Defect
from app.models.machine import Machine
from app.models.leave import Leave

router = APIRouter()

# Permissions
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

@router.get("/manager")
def get_manager_dashboard(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    today = date.today()
    year_start = date(today.year, 1, 1)
    
    # 1. Total Workers
    total_workers = db.query(Worker).filter(Worker.status == "Active").count()
    
    # 2. Present Today
    present_today = db.query(Attendance).filter(
        and_(Attendance.date == today, func.lower(Attendance.status) == "present")
    ).count()
    attendance_rate = round((present_today / total_workers * 100), 1) if total_workers > 0 else 0.0

    # 3. Low Stock Items
    low_stock = db.query(InventoryItem).filter(
        and_(InventoryItem.is_active == True, InventoryItem.current_stock <= InventoryItem.minimum_stock)
    ).count()

    # 4. Production Efficiency
    avg_eff = db.query(func.avg(ProductionEntry.efficiency)).filter(ProductionEntry.date == today).scalar() or 0.0
    avg_eff = round(float(avg_eff), 1)

    pending_leaves = db.query(Leave).filter(Leave.status == "Pending").count()

    ytd_totals = db.query(
        func.coalesce(func.sum(ProductionEntry.target), 0),
        func.coalesce(func.sum(ProductionEntry.completed), 0),
    ).filter(ProductionEntry.date >= year_start, ProductionEntry.date <= today).one()

    # 5. Daily Production Trend (Last 12 days)
    trend_entries = db.query(
        ProductionEntry.date, func.sum(ProductionEntry.completed).label("completed")
    ).group_by(ProductionEntry.date).order_by(ProductionEntry.date.desc()).limit(12).all()
    
    production_trend = [
        {"date": str(t[0]), "qty": int(t[1])} for t in reversed(trend_entries)
    ]

    # 6. Department attendance based on today's recorded attendance
    dept_attendance = db.query(
        Worker.department,
        func.count(Worker.worker_id),
        func.sum(case((Attendance.status.in_(["Present", "present", "Late", "late"]), 1), else_=0)),
    ).outerjoin(Attendance, and_(Attendance.worker_id == Worker.worker_id, Attendance.date == today)).filter(
        Worker.status == "Active"
    ).group_by(Worker.department).all()

    dept_att = [
        {
            "department": department or "General",
            "total_workers": int(total or 0),
            "present_count": int(present or 0),
            "absent_count": max(int(total or 0) - int(present or 0), 0),
        }
        for department, total, present in dept_attendance
    ]

    # 7. Defect Distribution
    defects_dist = db.query(
        Defect.defect_type, func.sum(Defect.quantity).label("qty")
    ).group_by(Defect.defect_type).order_by(desc("qty")).limit(5).all()
    
    defect_distribution = [
        {"type": d[0], "qty": int(d[1])} for d in defects_dist
    ]

    # 8. Monthly Orders (Sales Orders Volume)
    monthly_orders = []
    try:
        from app.models.order import Order
        from sqlalchemy import extract
        order_counts = db.query(
            extract('month', Order.created_at).label('month_num'),
            func.count(Order.id).label('count')
        ).group_by('month_num').order_by('month_num').all()
        
        month_map = {1: "Jan", 2: "Feb", 3: "Mar", 4: "Apr", 5: "May", 6: "Jun", 7: "Jul", 8: "Aug", 9: "Sep", 10: "Oct", 11: "Nov", 12: "Dec"}
        
        monthly_orders = [
            {"month": month_map.get(int(r.month_num), "Unknown"), "orders": int(r.count)}
            for r in order_counts if r.month_num is not None
        ]
    except Exception:
        pass

    # 9. Incidents Table
    incidents = []
    try:
        from app.models.machine_breakdown import MachineBreakdown
        recent_breakdowns = db.query(MachineBreakdown).order_by(MachineBreakdown.breakdown_date.desc()).limit(5).all()
        for b in recent_breakdowns:
            incidents.append({
                "incident": f"Machine breakdown: {b.problem}",
                "date": b.breakdown_date.strftime("%b %d") if b.breakdown_date else "Unknown",
                "time": "Active" if b.resolved_date is None else "Resolved",
                "section": b.machine.machine_name if b.machine else "Machinery",
                "severity": "High" if b.downtime > 2.0 else "Medium",
                "status": "Solved" if b.resolved_date is not None else "Pending"
            })
    except Exception:
        pass

    return {
        "kpis": {
            "total_workers": total_workers,
            "present_today": present_today,
            "attendance_rate": attendance_rate,
            "low_stock_count": low_stock,
            "production_efficiency": avg_eff,
            "pending_leaves": pending_leaves,
            "ytd_target": int(ytd_totals[0] or 0),
            "ytd_completed": int(ytd_totals[1] or 0),
        },
        "charts": {
            "production_trend": production_trend,
            "department_attendance": dept_att,
            "defect_distribution": defect_distribution,
            "monthly_orders": monthly_orders
        },
        "incidents": incidents
    }

@router.get("/hr")
def get_hr_dashboard(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    today = date.today()
    total_workers = db.query(Worker).filter(Worker.status == "Active").count()
    
    # Present / Absent counts
    present = db.query(Attendance).filter(
        and_(Attendance.date == today, Attendance.status == "Present")
    ).count()
        
    leaves_approved = db.query(Leave).filter(Leave.status == "Approved").count()
    leaves_pending = db.query(Leave).filter(Leave.status == "Pending").count()

    # Worker distribution by department
    dept_dist = db.query(
        Worker.department, func.count(Worker.worker_id)
    ).filter(Worker.status == "Active").group_by(Worker.department).all()

    return {
        "total_workers": total_workers,
        "present_today": present,
        "absent_today": total_workers - present,
        "leaves_approved": leaves_approved,
        "leaves_pending": leaves_pending,
        "department_distribution": [{"department": d[0] or "Other", "count": d[1]} for d in dept_dist]
    }

@router.get("/storekeeper")
def get_storekeeper_dashboard(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    # Inventory stats
    total_items = db.query(InventoryItem).filter(InventoryItem.is_active == True).count()
    low_stock_items = db.query(InventoryItem).filter(
        and_(InventoryItem.is_active == True, InventoryItem.current_stock <= InventoryItem.minimum_stock)
    ).all()
    
    # Inventory Valuation
    valuation = db.query(func.sum(InventoryItem.current_stock * InventoryItem.cost_price)).scalar() or 0.0
    
    # Pending Purchases
    pending_po = db.query(PurchaseOrder).filter(PurchaseOrder.status == "Pending").count()

    return {
        "total_items": total_items,
        "low_stock_count": len(low_stock_items),
        "total_valuation": round(float(valuation), 2),
        "pending_purchases_count": pending_po,
        "low_stock_items": [
            {
                "id": item.id,
                "item_code": item.item_code,
                "item_name": item.item_name,
                "current_stock": item.current_stock,
                "minimum_stock": item.minimum_stock,
                "warehouse": item.warehouse,
                "unit": item.unit
            } for item in low_stock_items
        ]
    }

@router.get("/supervisor")
def get_supervisor_dashboard(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    today = date.today()
    
    # Line performance
    lines = db.query(ProductionLine).filter(ProductionLine.status == "active").all()
    active_lines_count = len(lines)
    
    # Today's production summaries
    entries = db.query(ProductionEntry).filter(ProductionEntry.date == today).all()
    target_sum = sum(e.target for e in entries)
    completed_sum = sum(e.completed for e in entries)
    
    # Average efficiency today
    avg_eff = sum(e.efficiency for e in entries) / len(entries) if entries else 0.0

    # Downed Machines
    downed_machines = db.query(Machine).filter(Machine.status.in_(["Breakdown", "Maintenance"])).all()

    return {
        "active_lines_count": active_lines_count,
        "today_target": target_sum,
        "today_completed": completed_sum,
        "average_efficiency": round(avg_eff, 1),
        "downed_machines_count": len(downed_machines),
        "downed_machines_list": [
            {
                "id": m.id,
                "machine_code": m.machine_code,
                "machine_name": m.machine_name,
                "status": m.status
            } for m in downed_machines
        ]
    }

@router.get("/notifications")
def get_notifications(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    # Dynamically generate real-time system alerts
    alerts = []
    
    # 1. Check Low Stock Items
    low_stock = db.query(InventoryItem).filter(
        and_(InventoryItem.is_active == True, InventoryItem.current_stock <= InventoryItem.minimum_stock)
    ).limit(3).all()
    for item in low_stock:
        alerts.append({
            "id": f"low-stock-{item.id}",
            "type": "warning",
            "message": f"Inventory item '{item.item_name}' ({item.item_code}) is below minimum stock level! Current: {item.current_stock} {item.unit}.",
            "created_at": "Just Now"
        })

    # 2. Check Breakdown Machines
    broken = db.query(Machine).filter(Machine.status == "Breakdown").limit(2).all()
    for m in broken:
        alerts.append({
            "id": f"machine-down-{m.id}",
            "type": "error",
            "message": f"Machine asset '{m.machine_name}' ({m.machine_code}) is logged as BROKEN down! Immediate service required.",
            "created_at": "10m ago"
        })

    # 3. Check Critical Defects
    defects = db.query(Defect).filter(Defect.severity == "Critical").order_by(Defect.created_at.desc()).limit(2).all()
    for d in defects:
        alerts.append({
            "id": f"defect-{d.id}",
            "type": "error",
            "message": f"Critical Stitch defect of {d.quantity} units reported on Line {d.line_id} by operator W{d.worker_id}.",
            "created_at": "30m ago"
        })

    return alerts
