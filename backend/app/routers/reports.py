import csv
import io
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from datetime import date
from typing import List

from app.database import get_db
from app.auth.deps import RoleChecker
from app.models.user import User
from app.models.production_entry import ProductionEntry
from app.models.attendance import Attendance
from app.models.inventory_item import InventoryItem

router = APIRouter()

# Permissions
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

@router.get("/production/download")
def download_production_report(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    entries = db.query(ProductionEntry).order_by(ProductionEntry.date.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow([
        "Entry ID", "Production Order No", "Line Name", 
        "Date", "Target Units", "Completed Units", 
        "Reworked", "Rejected", "Efficiency (%)", "Remarks"
    ])
    
    for entry in entries:
        po_num = entry.production_order.production_number if entry.production_order else "N/A"
        line_name = entry.production_line.line_name if entry.production_line else "N/A"
        writer.writerow([
            str(entry.id), po_num, line_name,
            str(entry.date), entry.target, entry.completed,
            entry.reworked, entry.rejected, entry.efficiency,
            entry.remarks or ""
        ])
        
    output.seek(0)
    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename=production_report_{date.today()}.csv"
    return response

@router.get("/attendance/download")
def download_attendance_report(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    records = db.query(Attendance).order_by(Attendance.date.desc()).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow([
        "Record ID", "Worker ID", "Employee No", "First Name", "Last Name", 
        "Date", "Status", "Clock In", "Clock Out", "Deductions"
    ])
    
    for rec in records:
        emp_no = rec.worker.employee_no if rec.worker else "N/A"
        first = rec.worker.first_name if rec.worker else ""
        last = rec.worker.last_name if rec.worker else ""
        writer.writerow([
            str(rec.attendance_id), rec.worker_id, emp_no, first, last,
            str(rec.date), rec.status, 
            str(rec.clock_in) if rec.clock_in else "", 
            str(rec.clock_out) if rec.clock_out else "",
            rec.deductions or 0.0
        ])
        
    output.seek(0)
    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename=attendance_report_{date.today()}.csv"
    return response

@router.get("/inventory/download")
def download_inventory_report(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    items = db.query(InventoryItem).filter(InventoryItem.is_active == True).all()
    
    output = io.StringIO()
    writer = csv.writer(output)
    
    # Headers
    writer.writerow([
        "Item ID", "Item Code", "Item Name", "Category", 
        "Current Stock", "Minimum Stock", "Cost Price", 
        "Selling Price", "Warehouse Location", "Supplier ID"
    ])
    
    for item in items:
        writer.writerow([
            item.id, item.item_code, item.item_name, item.category_id or "",
            item.current_stock, item.minimum_stock, item.cost_price,
            item.selling_price or "", item.warehouse, item.supplier_id or ""
        ])
        
    output.seek(0)
    response = StreamingResponse(iter([output.getvalue()]), media_type="text/csv")
    response.headers["Content-Disposition"] = f"attachment; filename=inventory_report_{date.today()}.csv"
    return response
