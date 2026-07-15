from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List, Optional

from app.database import get_db
from app.schemas.production import (
    ProductionLineCreate, ProductionLineResponse
)
from app.crud import production as crud_production
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

# Role permissions
manager_only = RoleChecker(["manager"])
manager_or_supervisor = RoleChecker(["manager", "supervisor"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

@router.post("/", response_model=ProductionLineResponse, status_code=status.HTTP_201_CREATED)
def create_line(schema: ProductionLineCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    return crud_production.create_production_line(db, schema)

@router.get("/", response_model=List[ProductionLineResponse])
def get_lines(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_production_lines(db)

@router.put("/{id}", response_model=ProductionLineResponse)
def update_line(id: int, update_data: dict, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    line = crud_production.update_production_line(db, id, update_data)
    if not line:
        raise HTTPException(status_code=404, detail="Production line not found")
    return line

@router.delete("/{id}")
def delete_line(id: int, db: Session = Depends(get_db), current_user: User = Depends(manager_only)):
    success = crud_production.delete_production_line(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Production line not found")
    return {"message": "Production line deleted successfully"}

# Assign Worker
@router.post("/{id}/assign-worker")
def assign_worker(id: int, worker_id: int, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    lw = crud_production.assign_worker_to_line(db, id, worker_id)
    return {"message": "Worker assigned to line successfully", "data": {"id": lw.id, "line_id": lw.line_id, "worker_id": lw.worker_id}}

@router.delete("/{id}/remove-worker/{worker_id}")
def remove_worker(id: int, worker_id: int, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    success = crud_production.remove_worker_from_line(db, id, worker_id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return {"message": "Worker removed from line successfully"}

# Assign Machine
@router.post("/{id}/assign-machine")
def assign_machine(id: int, machine_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    lm = crud_production.assign_machine_to_line(db, id, machine_id)
    return {"message": "Machine assigned to line successfully", "data": {"id": lm.id, "line_id": lm.line_id, "machine_id": lm.machine_id}}

@router.delete("/{id}/remove-machine/{machine_id}")
def remove_machine(id: int, machine_id: UUID, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    success = crud_production.remove_machine_from_line(db, id, machine_id)
    if not success:
        raise HTTPException(status_code=404, detail="Assignment not found")
    return {"message": "Machine removed from line successfully"}
