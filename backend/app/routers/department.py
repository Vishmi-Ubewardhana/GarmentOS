from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.schemas.department import DepartmentCreate, DepartmentUpdate, DepartmentResponse, DepartmentDetailResponse, WorkerMini
from app.crud import department as crud_department
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

department_viewers = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])
department_editors = RoleChecker(["manager", "hr_officer"])

@router.post("/", response_model=DepartmentResponse, status_code=status.HTTP_201_CREATED)
def create_new_department(
    department: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_editors)
):
    # Unique department name validation
    existing_name = crud_department.get_department_by_name(db, name=department.department_name)
    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department name already exists"
        )
        
    # Unique department code validation
    existing_code = crud_department.get_department_by_code(db, code=department.department_code)
    if existing_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Department code already exists"
        )
        
    return crud_department.create_department(db=db, department=department)

@router.get("/", response_model=List[DepartmentResponse])
def read_departments(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_viewers)
):
    return crud_department.get_departments(
        db=db, skip=skip, limit=limit, active_only=False, search=search
    )

@router.get("/active", response_model=List[DepartmentResponse])
def read_active_departments(
    db: Session = Depends(get_db),
    current_user: User = Depends(department_viewers)
):
    return crud_department.get_departments(
        db=db, skip=0, limit=100, active_only=True
    )

@router.get("/search", response_model=List[DepartmentResponse])
def search_departments(
    q: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_viewers)
):
    return crud_department.get_departments(
        db=db, skip=0, limit=50, search=q
    )

@router.get("/{department_id}", response_model=DepartmentDetailResponse)
def read_single_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_viewers)
):
    db_department = crud_department.get_department(db=db, department_id=department_id)
    if not db_department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found"
        )
    return db_department

@router.get("/{department_id}/workers", response_model=List[WorkerMini])
def read_department_workers(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_viewers)
):
    db_department = crud_department.get_department(db=db, department_id=department_id)
    if not db_department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found"
        )
    return db_department.workers

@router.put("/{department_id}", response_model=DepartmentResponse)
def update_existing_department(
    department_id: int,
    department_update: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_editors)
):
    db_department = crud_department.get_department(db=db, department_id=department_id)
    if not db_department:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department not found"
        )
        
    if department_update.department_name is not None:
        existing_name = crud_department.get_department_by_name(db, name=department_update.department_name)
        if existing_name and existing_name.department_id != department_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Department name already exists"
            )
            
    if department_update.department_code is not None:
        existing_code = crud_department.get_department_by_code(db, code=department_update.department_code)
        if existing_code and existing_code.department_id != department_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Department code already exists"
            )
            
    return crud_department.update_department(
        db=db, department_id=department_id, department_update=department_update
    )

@router.delete("/{department_id}")
def delete_existing_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(department_editors)
):
    success, db_dept, message = crud_department.delete_department(db=db, department_id=department_id)
    if not success:
        if db_dept is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=message
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=message
            )
            
    return {"message": message, "department_id": department_id}
