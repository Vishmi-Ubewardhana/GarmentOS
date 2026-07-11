from sqlalchemy.orm import Session
from sqlalchemy import and_
from datetime import date, datetime
from uuid import UUID
from app.models.leave import Leave
from app.models.worker import Worker
from app.schemas.leave import LeaveCreate, LeaveUpdate

def get_leave(db: Session, leave_id: int) -> Leave | None:
    return db.query(Leave).filter(Leave.leave_id == leave_id).first()

def get_leaves(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    worker_id: int = None,
    status: str = None,
    department_id: int = None,
    start_date: date = None,
    end_date: date = None
):
    query = db.query(Leave)
    
    if worker_id is not None:
        query = query.filter(Leave.worker_id == worker_id)
        
    if status is not None:
        query = query.filter(Leave.status == status.lower())
        
    if department_id is not None:
        query = query.join(Worker).filter(Worker.department_id == department_id)
        
    if start_date is not None:
        query = query.filter(Leave.start_date >= start_date)
        
    if end_date is not None:
        query = query.filter(Leave.end_date <= end_date)
        
    return query.order_by(Leave.applied_date.desc()).offset(skip).limit(limit).all()

def create_leave(db: Session, leave: LeaveCreate, worker_id: int) -> Leave:
    total_days = (leave.end_date - leave.start_date).days + 1
    db_leave = Leave(
        worker_id=worker_id,
        leave_type=leave.leave_type,
        start_date=leave.start_date,
        end_date=leave.end_date,
        total_days=total_days,
        reason=leave.reason,
        attachment=leave.attachment,
        status="pending"
    )
    db.add(db_leave)
    db.commit()
    db.refresh(db_leave)
    return db_leave

def update_leave(db: Session, leave_id: int, leave_update: LeaveUpdate) -> Leave | None:
    db_leave = get_leave(db, leave_id)
    if not db_leave:
        return None
        
    update_data = leave_update.model_dump(exclude_unset=True)
    
    # Recalculate total_days if dates are updated
    if "start_date" in update_data or "end_date" in update_data:
        s_date = update_data.get("start_date", db_leave.start_date)
        e_date = update_data.get("end_date", db_leave.end_date)
        update_data["total_days"] = (e_date - s_date).days + 1
        
    for key, value in update_data.items():
        setattr(db_leave, key, value)
        
    db.commit()
    db.refresh(db_leave)
    return db_leave

def update_leave_status(db: Session, leave_id: int, status: str, approved_by: UUID = None) -> Leave | None:
    db_leave = get_leave(db, leave_id)
    if not db_leave:
        return None
        
    db_leave.status = status.lower()
    if status.lower() in ["approved", "rejected"]:
        db_leave.approved_by = approved_by
        db_leave.approved_date = datetime.now()
    else:
        db_leave.approved_by = None
        db_leave.approved_date = None
        
    db.commit()
    db.refresh(db_leave)
    return db_leave
