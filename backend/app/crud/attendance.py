from sqlalchemy import or_
from sqlalchemy.orm import Session
from datetime import date
from uuid import UUID
from app.models.attendance import Attendance
from app.models.worker import Worker
from app.schemas.attendance import AttendanceCreate, AttendanceUpdate

def get_attendance(db: Session, attendance_id: UUID):
    return db.query(Attendance).filter(Attendance.id == attendance_id).first()

def get_all_attendance(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    date_filter: date = None,
    status: str = None,
    search: str = None
):
    query = db.query(Attendance).join(Worker)
    if date_filter:
        query = query.filter(Attendance.date == date_filter)
    if status:
        query = query.filter(Attendance.status == status)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Worker.first_name.ilike(search_filter),
                Worker.last_name.ilike(search_filter),
                Worker.employee_no.ilike(search_filter)
            )
        )
    query = query.order_by(Attendance.date.desc(), Attendance.created_at.desc())
    return query.offset(skip).limit(limit).all()

def create_attendance(db: Session, attendance: AttendanceCreate):
    db_attendance = Attendance(**attendance.model_dump())
    db.add(db_attendance)
    db.commit()
    db.refresh(db_attendance)
    return db_attendance

def update_attendance(db: Session, attendance_id: UUID, attendance_update: AttendanceUpdate):
    db_attendance = get_attendance(db, attendance_id)
    if not db_attendance:
        return None
    update_data = attendance_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_attendance, key, value)
    db.commit()
    db.refresh(db_attendance)
    return db_attendance

def delete_attendance(db: Session, attendance_id: UUID):
    db_attendance = get_attendance(db, attendance_id)
    if not db_attendance:
        return None
    db.delete(db_attendance)
    db.commit()
    return db_attendance

def get_attendance_by_worker(db: Session, worker_id: int):
    return db.query(Attendance).filter(Attendance.worker_id == worker_id).order_by(Attendance.date.desc()).all()

def get_attendance_by_date(db: Session, date_filter: date):
    return db.query(Attendance).filter(Attendance.date == date_filter).all()

def get_today_attendance(db: Session):
    return get_attendance_by_date(db, date.today())

def create_bulk_attendance(db: Session, records: list[AttendanceCreate]):
    created_records = []
    for rec in records:
        existing = db.query(Attendance).filter(
            Attendance.worker_id == rec.worker_id,
            Attendance.date == rec.date
        ).first()
        if existing:
            update_data = rec.model_dump(exclude_unset=True)
            for k, v in update_data.items():
                setattr(existing, k, v)
            created_records.append(existing)
        else:
            db_att = Attendance(**rec.model_dump())
            db.add(db_att)
            created_records.append(db_att)
    db.commit()
    for item in created_records:
        db.refresh(item)
    return created_records

