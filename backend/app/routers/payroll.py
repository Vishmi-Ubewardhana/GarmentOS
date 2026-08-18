from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.schemas.payroll import PayrollCreate, PayrollUpdate, PayrollResponse
from app.crud import payroll as crud_payroll
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

payroll_viewers = RoleChecker(["manager", "hr_officer", "supervisor"])
payroll_editors = RoleChecker(["manager", "hr_officer"])

@router.post("/", response_model=PayrollResponse, status_code=status.HTTP_201_CREATED)
def create_payroll_record(
    schema: PayrollCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(payroll_editors)
):
    return crud_payroll.create_payroll(db, schema)

@router.get("/", response_model=List[PayrollResponse])
def list_payroll_records(
    skip: int = 0,
    limit: int = 100,
    month: Optional[str] = None,
    worker_id: Optional[int] = None,
    status_filter: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(payroll_viewers)
):
    return crud_payroll.get_payrolls(
        db, skip=skip, limit=limit, month=month, worker_id=worker_id, status=status_filter
    )

@router.get("/{payroll_id}", response_model=PayrollResponse)
def get_payroll_record(
    payroll_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(payroll_viewers)
):
    payroll = crud_payroll.get_payroll(db, payroll_id)
    if not payroll:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    return payroll

@router.put("/{payroll_id}", response_model=PayrollResponse)
def update_payroll_record(
    payroll_id: UUID,
    schema: PayrollUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(payroll_editors)
):
    updated = crud_payroll.update_payroll(db, payroll_id, schema)
    if not updated:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    return updated

@router.delete("/{payroll_id}")
def delete_payroll_record(
    payroll_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(payroll_editors)
):
    success = crud_payroll.delete_payroll(db, payroll_id)
    if not success:
        raise HTTPException(status_code=404, detail="Payroll record not found")
    return {"message": "Payroll record deleted successfully"}
