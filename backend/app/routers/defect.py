from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List, Optional

from app.database import get_db
from app.schemas.production import (
    DefectCreate, DefectResponse
)
from app.crud import production as crud_production
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

# Role permissions
manager_only = RoleChecker(["manager"])
manager_or_supervisor = RoleChecker(["manager", "supervisor"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

@router.post("/", response_model=DefectResponse, status_code=status.HTTP_201_CREATED)
def log_defect(schema: DefectCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    return crud_production.create_defect(db, schema)

@router.get("/", response_model=List[DefectResponse])
def get_defects_list(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_defects(db, skip, limit)

@router.get("/reports")
def get_defect_reports(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_defect_analytics(db)

@router.get("/{id}", response_model=DefectResponse)
def get_defect_detail(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    defect = crud_production.get_defect(db, id)
    if not defect:
        raise HTTPException(status_code=404, detail="Defect record not found")
    return defect

@router.put("/{id}", response_model=DefectResponse)
def update_defect_detail(id: UUID, update_data: dict, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    defect = crud_production.update_defect(db, id, update_data)
    if not defect:
        raise HTTPException(status_code=404, detail="Defect record not found")
    return defect

@router.delete("/{id}")
def delete_defect_detail(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(manager_only)):
    success = crud_production.delete_defect(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Defect record not found")
    return {"message": "Defect record deleted successfully"}
