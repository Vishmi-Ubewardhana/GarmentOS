from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from sqlalchemy import func, and_, desc, case
from datetime import date, timedelta
from typing import List, Optional, Dict, Any
import pandas as pd
import numpy as np
import io
from fastapi.responses import StreamingResponse

from app.database import get_db
from app.auth.deps import RoleChecker
from app.models.user import User
from app.models.production_entry import ProductionEntry
from app.models.production_line import ProductionLine
from app.models.attendance import Attendance
from app.models.defect import Defect
from app.models.worker import Worker
from app.models.department import Department

router = APIRouter()

all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

# =========================================================
# 1. ANALYTICS TRENDS & OUTLIERS
# =========================================================

@router.get("/trends")
def get_analytics_trends(
    from_date: date = Query(..., description="Start date YYYY-MM-DD"),
    to_date: date = Query(..., description="End date YYYY-MM-DD"),
    line_id: Optional[int] = Query(None, description="Optional filter by line ID"),
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    try:
        # 1. Query daily efficiency stats
        eff_query = db.query(
            ProductionEntry.date.label("date"),
            func.avg(ProductionEntry.efficiency).label("efficiency"),
            func.sum(ProductionEntry.completed).label("completed"),
            func.sum(ProductionEntry.target).label("target")
        )
        if line_id:
            eff_query = eff_query.filter(ProductionEntry.production_line_id == line_id)
        
        eff_query = eff_query.filter(
            and_(ProductionEntry.date >= from_date, ProductionEntry.date <= to_date)
        ).group_by(ProductionEntry.date).order_by(ProductionEntry.date.asc())
        
        eff_results = eff_query.all()

        # 2. Query daily attendance rate
        # We need count(Present) / count(Total Active Workers)
        # For simplicity, calculate daily attendance rate as count(present) / total active today
        att_query = db.query(
            Attendance.date.label("date"),
            func.count(Attendance.id).label("total"),
            func.sum(case((Attendance.status == "present", 1), else_=0)).label("present")
        ).filter(
            and_(Attendance.date >= from_date, Attendance.date <= to_date)
        ).group_by(Attendance.date).order_by(Attendance.date.asc())

        att_results = att_query.all()
        att_map = {
            str(r.date): round((r.present / r.total) * 100, 1) if r.total > 0 else 100.0
            for r in att_results
        }

        # 3. Query daily defect counts
        defect_query = db.query(
            func.date(Defect.created_at).label("date"),
            func.sum(Defect.quantity).label("defects")
        ).filter(
            and_(func.date(Defect.created_at) >= from_date, func.date(Defect.created_at) <= to_date)
        )
        if line_id:
            defect_query = defect_query.filter(Defect.line_id == line_id)
        
        defect_results = defect_query.group_by(func.date(Defect.created_at)).all()
        defect_map = {str(r.date): int(r.defects) for r in defect_results}

        # Construct basic list
        data_list = []
        for r in eff_results:
            d_str = str(r.date)
            eff_val = round(float(r.efficiency or 0.0), 2)
            data_list.append({
                "date": d_str,
                "efficiency": eff_val,
                "completed": int(r.completed or 0),
                "target": int(r.target or 0),
                "attendance_rate": att_map.get(d_str, 0.0),
                "defects": defect_map.get(d_str, 0)
            })

        # Return empty list if no data
        if not data_list:
            return []

        # 4. Convert to Pandas for Statistical Outlier detection
        df = pd.DataFrame(data_list)
        df["rolling_mean"] = df["efficiency"].rolling(window=7, min_periods=1).mean()
        df["rolling_std"] = df["efficiency"].rolling(window=7, min_periods=1).std().fillna(0.0)

        outliers = []
        for idx, row in df.iterrows():
            eff = row["efficiency"]
            mean = row["rolling_mean"]
            std = row["rolling_std"]
            
            # Anomaly bounds (using 1.75 sigma)
            is_outlier = False
            label = "Normal"
            
            if std > 1.0: # Only flag if variance is non-negligible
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
                "completed": int(row["completed"]),
                "target": int(row["target"]),
                "attendance_rate": float(row["attendance_rate"]),
                "defects": int(row["defects"]),
                "rolling_mean": round(float(mean), 2),
                "rolling_std": round(float(std), 2),
                "is_outlier": is_outlier,
                "outlier_label": label
            })

        return outliers

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate trends: {str(e)}")


# =========================================================
# 2. COMPARISON ENDPOINTS
# =========================================================

@router.get("/comparison")
def get_analytics_comparison(
    from_date: date = Query(..., description="Start date YYYY-MM-DD"),
    to_date: date = Query(..., description="End date YYYY-MM-DD"),
    group_by: str = Query("line", pattern="^(line|department)$", description="Group by line or department"),
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    try:
        if group_by == "line":
            results = db.query(
                ProductionLine.line_name.label("group_name"),
                func.sum(ProductionEntry.completed).label("total_completed"),
                func.sum(ProductionEntry.target).label("total_target"),
                func.avg(ProductionEntry.efficiency).label("avg_efficiency"),
                func.sum(ProductionEntry.reworked + ProductionEntry.rejected).label("total_defects")
            ).join(
                ProductionEntry, ProductionEntry.production_line_id == ProductionLine.id
            ).filter(
                and_(ProductionEntry.date >= from_date, ProductionEntry.date <= to_date)
            ).group_by(ProductionLine.line_name).all()
        else:
            # Group by department by joining ProductionLine to Department
            results = db.query(
                Department.department_name.label("group_name"),
                func.sum(ProductionEntry.completed).label("total_completed"),
                func.sum(ProductionEntry.target).label("total_target"),
                func.avg(ProductionEntry.efficiency).label("avg_efficiency"),
                func.sum(ProductionEntry.reworked + ProductionEntry.rejected).label("total_defects")
            ).join(
                ProductionLine, ProductionEntry.production_line_id == ProductionLine.id
            ).join(
                Department, ProductionLine.department_id == Department.department_id
            ).filter(
                and_(ProductionEntry.date >= from_date, ProductionEntry.date <= to_date)
            ).group_by(Department.department_name).all()

        comparison_data = []
        for r in results:
            comparison_data.append({
                "group_name": r.group_name or "General",
                "completed": int(r.total_completed or 0),
                "target": int(r.total_target or 0),
                "avg_efficiency": round(float(r.avg_efficiency or 0.0), 2),
                "defects": int(r.total_defects or 0)
            })
            
        return comparison_data

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate comparisons: {str(e)}")


# =========================================================
# 3. CORRELATION ENDPOINTS (SCATTER PLOT DATA)
# =========================================================

@router.get("/correlation")
def get_analytics_correlation(
    from_date: date = Query(..., description="Start date YYYY-MM-DD"),
    to_date: date = Query(..., description="End date YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    try:
        # Correlation 1: Overtime vs Defect Rate by Line & Day
        # Group production entries by line and date, fetch completed, defects, and sum of worker overtime hours
        overtime_defects = db.query(
            ProductionLine.line_name.label("line_name"),
            ProductionEntry.date.label("date"),
            func.sum(ProductionEntry.reworked + ProductionEntry.rejected).label("defects"),
            func.avg(ProductionEntry.efficiency).label("efficiency"),
            func.sum(Attendance.overtime_hours).label("total_overtime")
        ).select_from(ProductionEntry).join(
            ProductionLine, ProductionLine.id == ProductionEntry.production_line_id
        ).join(
            LineWorker, LineWorker.line_id == ProductionLine.id
        ).join(
            Attendance, and_(Attendance.worker_id == LineWorker.worker_id, Attendance.date == ProductionEntry.date)
        ).filter(
            and_(ProductionEntry.date >= from_date, ProductionEntry.date <= to_date)
        ).group_by(ProductionLine.line_name, ProductionEntry.date).all()

        overtime_vs_defects = [
            {
                "line_name": r.line_name,
                "date": str(r.date),
                "overtime_hours": float(r.total_overtime or 0.0),
                "defects": int(r.defects or 0),
                "efficiency": round(float(r.efficiency or 0.0), 2)
            }
            for r in overtime_defects
        ]

        return {
            "overtime_vs_defects": overtime_vs_defects
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate correlations: {str(e)}")


# =========================================================
# 4. HEATMAP ENDPOINT
# =========================================================

@router.get("/attendance-heatmap")
def get_attendance_heatmap(
    from_date: date = Query(..., description="Start date YYYY-MM-DD"),
    to_date: date = Query(..., description="End date YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    try:
        results = db.query(
            Worker.department.label("department"),
            Attendance.date.label("date"),
            func.count(Attendance.id).label("total"),
            func.sum(case((Attendance.status == "Present", 1), else_=0)).label("present")
        ).join(
            Worker, Worker.worker_id == Attendance.worker_id
        ).filter(
            and_(Attendance.date >= from_date, Attendance.date <= to_date)
        ).group_by(Worker.department, Attendance.date).all()

        dept_data = {}
        for r in results:
            dept = r.department or "General"
            if dept not in dept_data:
                dept_data[dept] = {1: [], 2: [], 3: [], 4: [], 5: []}
            
            weekday = r.date.weekday() + 1
            if 1 <= weekday <= 5:
                rate = (r.present / r.total * 100.0) if r.total > 0 else 100.0
                dept_data[dept][weekday].append(rate)

        heatmap_list = []
        for dept in sorted(dept_data.keys()):
            days = dept_data[dept]
            
            def get_avg(day_num):
                rates = days[day_num]
                return round(sum(rates) / len(rates), 1) if rates else 0.0

            heatmap_list.append({
                "dept": dept,
                "Mon": get_avg(1),
                "Tue": get_avg(2),
                "Wed": get_avg(3),
                "Thu": get_avg(4),
                "Fri": get_avg(5)
            })

        return heatmap_list

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to generate attendance heatmap: {str(e)}")


# =========================================================
# 5. CSV EXPORT FOR DATA ANALYSTS
# =========================================================

@router.get("/export/excel")
def export_analytics_data(
    from_date: date = Query(..., description="Start date YYYY-MM-DD"),
    to_date: date = Query(..., description="End date YYYY-MM-DD"),
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    try:
        # Query detailed production entries
        entries = db.query(
            ProductionEntry.date,
            ProductionEntry.completed,
            ProductionEntry.target,
            ProductionEntry.efficiency,
            ProductionEntry.reworked,
            ProductionEntry.rejected
        ).filter(
            and_(ProductionEntry.date >= from_date, ProductionEntry.date <= to_date)
        ).all()

        # Convert to Pandas DataFrame
        df = pd.DataFrame([
            {
                "Date": str(e.date),
                "Completed Qty": int(e.completed or 0),
                "Target Qty": int(e.target or 0),
                "Efficiency %": round(float(e.efficiency or 0.0), 2),
                "Defects Qty": int((e.reworked or 0) + (e.rejected or 0))
            }
            for e in entries
        ])

        # Buffer output stream
        output = io.StringIO()
        df.to_csv(output, index=False)
        output.seek(0)
        
        headers = {
            'Content-Disposition': f'attachment; filename="GarmentOS_Analytics_{from_date}_to_{to_date}.csv"'
        }
        
        return StreamingResponse(
            io.BytesIO(output.getvalue().encode("utf-8")),
            media_type="text/csv",
            headers=headers
        )

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Failed to export analytics: {str(e)}")


# Import LineWorker relationship locally to prevent circular import errors
from app.models.line_worker import LineWorker
