from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import date

from app.database import get_db
from app.schemas.leave import LeaveCreate, LeaveUpdate, LeaveResponse
from app.crud import leave as crud_leave
from app.crud import worker as crud_worker
from app.auth.deps import RoleChecker, get_current_user
from app.models.user import User
from app.models.leave import Leave
from app.models.worker import Worker
from app.models.department import Department

router = APIRouter()

all_users = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper", "worker"])
hr_and_manager = RoleChecker(["manager", "hr_officer"])
manager_only = RoleChecker(["manager"])

@router.post("/apply", response_model=LeaveResponse, status_code=status.HTTP_201_CREATED)
def apply_leave(
    leave: LeaveCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_users)
):
    # Rule: If worker is applying, force worker_id to their own worker_id
    if current_user.role == "worker":
        if not current_user.worker_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="User account is not linked to any worker profile"
            )
        worker_id = current_user.worker_id
    else:
        # HR or Manager can apply for any worker
        if leave.worker_id is None:
            if not current_user.worker_id:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Please specify worker_id"
                )
            worker_id = current_user.worker_id
        else:
            worker_id = leave.worker_id

    # Verify worker exists
    db_worker = crud_worker.get_worker(db, worker_id=worker_id)
    if not db_worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Worker profile not found"
        )
        
    # Check start date is before end date (already verified in schema, but double check)
    if leave.start_date > leave.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Start date must be before end date"
        )
        
    return crud_leave.create_leave(db=db, leave=leave, worker_id=worker_id)

@router.get("/my-leaves", response_model=List[LeaveResponse])
def get_my_leaves(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_users)
):
    if not current_user.worker_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="User account is not linked to any worker profile"
        )
    return crud_leave.get_leaves(db=db, worker_id=current_user.worker_id)

@router.put("/cancel/{leave_id}", response_model=LeaveResponse)
def cancel_leave(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_users)
):
    db_leave = crud_leave.get_leave(db, leave_id=leave_id)
    if not db_leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
        
    # Validation: workers can only cancel their own leaves
    if current_user.role == "worker" and db_leave.worker_id != current_user.worker_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only cancel your own leave requests"
        )
        
    # Validation: leave can only be cancelled if it is pending
    if db_leave.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot cancel leave request that is already {db_leave.status}"
        )
        
    return crud_leave.update_leave_status(db=db, leave_id=leave_id, status="cancelled")

@router.get("/pending", response_model=List[LeaveResponse])
def read_pending_leaves(
    db: Session = Depends(get_db),
    current_user: User = Depends(hr_and_manager)
):
    return crud_leave.get_leaves(db=db, status="pending")

@router.put("/{leave_id}/approve", response_model=LeaveResponse)
def approve_leave(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(hr_and_manager)
):
    db_leave = crud_leave.get_leave(db, leave_id=leave_id)
    if not db_leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
        
    if db_leave.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot approve leave request that is already {db_leave.status}"
        )
        
    return crud_leave.update_leave_status(db=db, leave_id=leave_id, status="approved", approved_by=current_user.id)

@router.put("/{leave_id}/reject", response_model=LeaveResponse)
def reject_leave(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(hr_and_manager)
):
    db_leave = crud_leave.get_leave(db, leave_id=leave_id)
    if not db_leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
        
    if db_leave.status != "pending":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot reject leave request that is already {db_leave.status}"
        )
        
    return crud_leave.update_leave_status(db=db, leave_id=leave_id, status="rejected", approved_by=current_user.id)

@router.get("/report", response_model=List[LeaveResponse])
def get_leave_report(
    worker_id: Optional[int] = None,
    status: Optional[str] = None,
    department_id: Optional[int] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(hr_and_manager)
):
    return crud_leave.get_leaves(
        db=db, worker_id=worker_id, status=status, department_id=department_id
    )

@router.get("/today", response_model=List[LeaveResponse])
def get_today_leaves(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_users)
):
    today = date.today()
    # Fetch leaves where today is between start_date and end_date (inclusive) and status is approved
    return db.query(Leave).filter(
        Leave.status == "approved",
        Leave.start_date <= today,
        Leave.end_date >= today
    ).all()

@router.get("/department-stats")
def get_department_leave_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_users)
):
    # Calculate approved leave count grouped by department
    today = date.today()
    results = db.query(
        Department.department_name,
        func.count(Leave.leave_id)
    ).select_from(Leave).join(Worker).join(Department).filter(
        Leave.status == "approved",
        Leave.start_date <= today,
        Leave.end_date >= today
    ).group_by(Department.department_name).all()
    
    return [{"department": r[0], "count": r[1]} for r in results]

# Default fallback list endpoint
@router.get("/", response_model=List[LeaveResponse])
def list_leaves(
    worker_id: Optional[int] = None,
    status: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_users)
):
    # Fallback to current worker leaves if user is worker
    if current_user.role == "worker":
        return crud_leave.get_leaves(db=db, worker_id=current_user.worker_id)
    return crud_leave.get_leaves(db=db, worker_id=worker_id, status=status)

@router.delete("/{leave_id}")
def delete_leave(
    leave_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(hr_and_manager)
):
    db_leave = crud_leave.get_leave(db, leave_id=leave_id)
    if not db_leave:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Leave request not found"
        )
    db.delete(db_leave)
    db.commit()
    return {"message": "Leave request deleted successfully"}
