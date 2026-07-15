from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List, Optional

from app.database import get_db
from app.schemas.production import (
    MachineCreate, MachineResponse,
    MachineMaintenanceCreate, MachineMaintenanceResponse,
    MachineBreakdownCreate, MachineBreakdownResponse,
    MachineDashboard
)
from app.crud import production as crud_production
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

# Role permissions
manager_only = RoleChecker(["manager"])
manager_or_storekeeper = RoleChecker(["manager", "store_keeper"])
manager_or_supervisor_or_storekeeper = RoleChecker(["manager", "supervisor", "store_keeper"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

@router.post("/", response_model=MachineResponse, status_code=status.HTTP_201_CREATED)
def register_machine(schema: MachineCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_storekeeper)):
    return crud_production.create_machine(db, schema)

@router.get("/", response_model=List[MachineResponse])
def get_machines_list(status: Optional[str] = None, skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_machines(db, status, skip, limit)

@router.get("/dashboard", response_model=MachineDashboard)
def get_dashboard_metrics(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_machine_dashboard(db)

@router.get("/{id}", response_model=MachineResponse)
def get_machine_detail(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    mach = crud_production.get_machine(db, id)
    if not mach:
        raise HTTPException(status_code=404, detail="Machine not found")
    return mach

@router.put("/{id}", response_model=MachineResponse)
def update_machine_detail(id: UUID, update_data: dict, db: Session = Depends(get_db), current_user: User = Depends(manager_or_storekeeper)):
    mach = crud_production.update_machine(db, id, update_data)
    if not mach:
        raise HTTPException(status_code=404, detail="Machine not found")
    return mach

@router.delete("/{id}")
def delete_machine_detail(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(manager_only)):
    success = crud_production.delete_machine(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Machine not found")
    return {"message": "Machine deleted successfully"}

# Maintenance log
@router.post("/{id}/maintenance", response_model=MachineMaintenanceResponse, status_code=status.HTTP_201_CREATED)
def add_maintenance_log(id: UUID, schema: MachineMaintenanceCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_storekeeper)):
    return crud_production.create_machine_maintenance(db, id, schema)

@router.get("/{id}/maintenance", response_model=List[MachineMaintenanceResponse])
def list_maintenance_logs(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_machine_maintenances(db, id)

# Breakdown log
@router.post("/{id}/breakdown", response_model=MachineBreakdownResponse, status_code=status.HTTP_201_CREATED)
def add_breakdown_log(id: UUID, schema: MachineBreakdownCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor_or_storekeeper)):
    return crud_production.create_machine_breakdown(db, id, schema)

@router.get("/{id}/breakdown", response_model=List[MachineBreakdownResponse])
def list_breakdown_logs(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_machine_breakdowns(db, id)
