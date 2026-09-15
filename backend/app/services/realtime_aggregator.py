from datetime import date
from sqlalchemy.orm import Session
from sqlalchemy import func, and_
from typing import Dict, Any, Tuple

from app.models.production_line import ProductionLine
from app.models.line_worker import LineWorker
from app.models.line_machine import LineMachine
from app.models.attendance import Attendance
from app.models.production_order import ProductionOrder
from app.models.production_entry import ProductionEntry
from app.models.product import Product
from app.models.machine_breakdown import MachineBreakdown
from app.models.payroll import Payroll
from app.schemas.ml import ProductivityRequest

DAY_MAP = {
    0: "Monday",
    1: "Tuesday",
    2: "Wednesday",
    3: "Thursday",
    4: "Friday",
    5: "Saturday",
    6: "Sunday"
}

def get_quarter_str(current_date: date) -> str:
    month = current_date.month
    if month in [1, 2, 3]:
        return "Quarter1"
    elif month in [4, 5, 6]:
        return "Quarter2"
    elif month in [7, 8, 9]:
        return "Quarter3"
    else:
        return "Quarter4"

class RealtimeAggregator:

    @staticmethod
    def get_line_telemetry(db: Session, line_id: int) -> Tuple[ProductivityRequest, Dict[str, Any]]:
        today = date.today()
        
        # 1. Fetch Production Line
        line = db.query(ProductionLine).filter(ProductionLine.id == line_id).first()
        if not line:
            raise ValueError(f"Production line {line_id} was not found")

        line_name = line.line_name
        if not line.department_rel:
            raise ValueError(f"Department is not configured for production line {line_id}")
        dept_name = line.department_rel.department_name

        # 2. Active Line Workers & Attendance
        line_worker_ids = [lw.worker_id for lw in db.query(LineWorker).filter(LineWorker.line_id == line_id).all()]
        total_assigned_workers = len(line_worker_ids)
        
        if total_assigned_workers > 0:
            present_count = db.query(Attendance).filter(
                and_(
                    Attendance.worker_id.in_(line_worker_ids),
                    Attendance.date == today,
                    Attendance.status.in_(["Present", "half-day"])
                )
            ).count()
            no_of_workers = present_count
        else:
            raise ValueError(f"No workers are assigned to production line {line_id}")

        if no_of_workers == 0:
            raise ValueError(f"No workers are recorded as present for production line {line_id} today")

        # 3. Targeted Productivity & SMV from Active Orders
        active_entry = db.query(ProductionEntry).filter(
            and_(
                ProductionEntry.production_line_id == line_id,
                ProductionEntry.date == today
            )
        ).order_by(ProductionEntry.created_at.desc()).first()

        active_po = None
        if line and line.current_order_id:
            active_po = db.query(ProductionOrder).filter(
                and_(
                    ProductionOrder.customer_order_id == line.current_order_id,
                    ProductionOrder.status.in_(["In Progress", "in_progress"])
                )
            ).first()

        smv = None
        targeted_productivity = None

        if active_po and active_po.product:
            smv = float(getattr(active_po.product, "smv", 0) or 0)
            target_eff = getattr(active_po, "target_efficiency", None)
            if target_eff is None:
                raise ValueError(f"Target productivity is not configured for production order on line {line_id}")
            targeted_productivity = float(target_eff) / 100.0 if float(target_eff) > 1.0 else float(target_eff)
        elif active_entry and active_entry.production_order and active_entry.production_order.product:
            smv = float(getattr(active_entry.production_order.product, "smv", 0) or 0)

        if not smv or not targeted_productivity:
            raise ValueError(f"No active product and productivity target are configured for production line {line_id}")

        # 4. WIP (Work In Progress)
        entries_today = db.query(ProductionEntry).filter(
            and_(
                ProductionEntry.production_line_id == line_id,
                ProductionEntry.date == today
            )
        ).all()

        if entries_today:
            total_target = sum(e.target for e in entries_today)
            total_completed = sum(e.completed for e in entries_today)
            wip = max(float(total_target - total_completed), 0.0)
        else:
            wip = 0.0

        # 5. Machine Downtime & Idle Men
        line_machine_ids = [lm.machine_id for lm in db.query(LineMachine).filter(LineMachine.line_id == line_id).all()]
        
        idle_time = 0.0
        idle_men = 0

        if line_machine_ids:
            breakdowns = db.query(MachineBreakdown).filter(
                and_(
                    MachineBreakdown.machine_id.in_(line_machine_ids),
                    func.date(MachineBreakdown.breakdown_date) == today
                )
            ).all()
            
            for b in breakdowns:
                idle_time += float(b.downtime_minutes or 0.0)
            
            idle_men = len(breakdowns)

        # 6. Overtime & Incentives
        over_time = 0
        incentive = 0

        if line_worker_ids:
            att_records = db.query(Attendance).filter(
                and_(
                    Attendance.worker_id.in_(line_worker_ids),
                    Attendance.date == today
                )
            ).all()
            for att in att_records:
                if att.overtime_hours:
                    over_time += int(att.overtime_hours * 60)  # minutes
            
            # Monthly incentive breakdown for line
            current_month_str = today.strftime("%Y-%m")
            payrolls = db.query(Payroll).filter(
                and_(
                    Payroll.worker_id.in_(line_worker_ids),
                    Payroll.month == current_month_str
                )
            ).all()
            if payrolls:
                incentive = int(sum(float(p.incentive) for p in payrolls))

        # 7. Style Changes Today
        distinct_styles = db.query(func.count(func.distinct(ProductionEntry.production_order_id))).filter(
            and_(
                ProductionEntry.production_line_id == line_id,
                ProductionEntry.date == today
            )
        ).scalar() or 0

        no_of_style_change = max(distinct_styles - 1, 0)

        # 8. Dynamic Date & Quarter
        quarter_str = get_quarter_str(today)
        day_str = DAY_MAP[today.weekday()]

        req = ProductivityRequest(
            production_date=today,
            quarter=quarter_str,
            department=dept_name,
            day=day_str,
            team=line_id,
            targeted_productivity=targeted_productivity,
            smv=smv,
            wip=wip,
            over_time=over_time,
            incentive=incentive,
            idle_time=idle_time,
            idle_men=idle_men,
            no_of_style_change=no_of_style_change,
            no_of_workers=no_of_workers
        )

        metadata = {
            "line_id": line_id,
            "line_name": line_name,
            "total_assigned_workers": total_assigned_workers,
            "active_workers_present": no_of_workers,
            "downtime_events_count": idle_men,
            "data_source": "realtime_db"
        }

        return req, metadata
