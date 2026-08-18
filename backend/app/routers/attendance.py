from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date as date_type
from uuid import UUID

from app.database import get_db
from app.schemas.attendance import AttendanceCreate, AttendanceUpdate, AttendanceResponse
from app.crud import attendance as crud_attendance
from app.auth.deps import RoleChecker, get_current_user
from app.models.user import User

router = APIRouter()

attendance_viewers = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])
attendance_editors = RoleChecker(["manager", "hr_officer", "supervisor"])

@router.post("/", response_model=AttendanceResponse, status_code=status.HTTP_201_CREATED)
async def create_new_attendance(
    attendance: AttendanceCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_editors)
):
    # Ensure there isn't already a record for this worker on this date
    from app.models.attendance import Attendance
    existing = db.query(Attendance).filter(
        Attendance.worker_id == attendance.worker_id,
        Attendance.date == attendance.date
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Attendance record already exists for this worker on {attendance.date}"
        )
    res = crud_attendance.create_attendance(db=db, attendance=attendance)
    
    # Broadcast event
    from app.routers.websocket import manager as ws_manager
    try:
        await ws_manager.broadcast({
            "event": "ATTENDANCE_LOGGED",
            "data": {
                "id": str(res.id),
                "worker_id": res.worker_id,
                "status": res.status,
                "date": str(res.date)
            }
        })
    except Exception:
        pass
        
    return res

@router.post("/bulk", response_model=List[AttendanceResponse], status_code=status.HTTP_201_CREATED)
async def create_bulk_attendance_records(
    records: List[AttendanceCreate],
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_editors)
):
    res_list = crud_attendance.create_bulk_attendance(db=db, records=records)
    
    # Broadcast event
    from app.routers.websocket import manager as ws_manager
    try:
        await ws_manager.broadcast({
            "event": "BULK_ATTENDANCE_LOGGED",
            "data": {
                "count": len(res_list),
                "date": str(res_list[0].date) if res_list else str(date.today())
            }
        })
    except Exception:
        pass
        
    return res_list



@router.get("/", response_model=List[AttendanceResponse])
def read_attendances(
    skip: int = 0,
    limit: int = 100,
    date: Optional[date_type] = None,
    status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_viewers)
):
    return crud_attendance.get_all_attendance(
        db=db, skip=skip, limit=limit, date_filter=date, status=status, search=search
    )

@router.get("/today", response_model=List[AttendanceResponse])
def read_today_attendance(
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_viewers)
):
    return crud_attendance.get_today_attendance(db=db)

@router.get("/worker/{worker_id}", response_model=List[AttendanceResponse])
def read_worker_attendance(
    worker_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_viewers)
):
    return crud_attendance.get_attendance_by_worker(db=db, worker_id=worker_id)

@router.get("/date/{date_val}", response_model=List[AttendanceResponse])
def read_date_attendance(
    date_val: date_type,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_viewers)
):
    return crud_attendance.get_attendance_by_date(db=db, date_filter=date_val)

@router.get("/{attendance_id}", response_model=AttendanceResponse)
def read_single_attendance(
    attendance_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_viewers)
):
    db_attendance = crud_attendance.get_attendance(db=db, attendance_id=attendance_id)
    if not db_attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    return db_attendance

@router.put("/{attendance_id}", response_model=AttendanceResponse)
def update_existing_attendance(
    attendance_id: UUID,
    attendance_update: AttendanceUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_editors)
):
    db_attendance = crud_attendance.update_attendance(
        db=db, attendance_id=attendance_id, attendance_update=attendance_update
    )
    if not db_attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    return db_attendance

@router.delete("/{attendance_id}")
def delete_existing_attendance(
    attendance_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(attendance_editors)
):
    db_attendance = crud_attendance.delete_attendance(db=db, attendance_id=attendance_id)
    if not db_attendance:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Attendance record not found"
        )
    return {"message": "Attendance record successfully deleted", "id": attendance_id}
