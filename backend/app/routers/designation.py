from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.schemas.designation import DesignationCreate, DesignationUpdate, DesignationResponse, DesignationDetailResponse
from app.crud import designation as crud_designation
from app.crud import department as crud_department
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

designation_viewers = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])
designation_editors = RoleChecker(["manager", "hr_officer"])

@router.post("/", response_model=DesignationResponse, status_code=status.HTTP_201_CREATED)
def create_new_designation(
    designation: DesignationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_editors)
):
    # Verify department exists
    dept = crud_department.get_department(db, department_id=designation.department_id)
    if not dept:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Department does not exist"
        )

    # Unique name validation
    existing_name = crud_designation.get_designation_by_name(db, name=designation.designation_name)
    if existing_name:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Designation name already exists"
        )
        
    # Unique code validation
    existing_code = crud_designation.get_designation_by_code(db, code=designation.designation_code)
    if existing_code:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Designation code already exists"
        )
        
    return crud_designation.create_designation(db=db, designation=designation)

@router.get("/", response_model=List[DesignationResponse])
def read_designations(
    skip: int = 0,
    limit: int = 100,
    department_id: Optional[int] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_viewers)
):
    return crud_designation.get_designations(
        db=db, skip=skip, limit=limit, active_only=False, department_id=department_id, search=search
    )

@router.get("/active", response_model=List[DesignationResponse])
def read_active_designations(
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_viewers)
):
    return crud_designation.get_designations(
        db=db, skip=0, limit=200, active_only=True
    )

@router.get("/department/{department_id}", response_model=List[DesignationResponse])
def read_department_designations(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_viewers)
):
    return crud_designation.get_designations(
        db=db, skip=0, limit=100, active_only=False, department_id=department_id
    )

@router.get("/{designation_id}", response_model=DesignationDetailResponse)
def read_single_designation(
    designation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_viewers)
):
    db_designation = crud_designation.get_designation(db=db, designation_id=designation_id)
    if not db_designation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Designation not found"
        )
    return db_designation

@router.put("/{designation_id}", response_model=DesignationResponse)
def update_existing_designation(
    designation_id: int,
    designation_update: DesignationUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_editors)
):
    db_designation = crud_designation.get_designation(db=db, designation_id=designation_id)
    if not db_designation:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Designation not found"
        )
        
    if designation_update.department_id is not None:
        dept = crud_department.get_department(db, department_id=designation_update.department_id)
        if not dept:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Department does not exist"
            )

    if designation_update.designation_name is not None:
        existing_name = crud_designation.get_designation_by_name(db, name=designation_update.designation_name)
        if existing_name and existing_name.designation_id != designation_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Designation name already exists"
            )
            
    if designation_update.designation_code is not None:
        existing_code = crud_designation.get_designation_by_code(db, code=designation_update.designation_code)
        if existing_code and existing_code.designation_id != designation_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Designation code already exists"
            )
            
    return crud_designation.update_designation(
        db=db, designation_id=designation_id, designation_update=designation_update
    )

@router.delete("/{designation_id}")
def delete_existing_designation(
    designation_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(designation_editors)
):
    success, db_desig, message = crud_designation.delete_designation(db=db, designation_id=designation_id)
    if not success:
        if db_desig is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=message
            )
        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=message
            )
            
    return {"message": message, "designation_id": designation_id}
