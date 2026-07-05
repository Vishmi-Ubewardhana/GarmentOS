from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.schemas.worker import WorkerCreate, WorkerUpdate, WorkerResponse
from app.crud import worker as crud_worker
from app.auth.deps import RoleChecker, get_current_user
from app.models.user import User

router = APIRouter()

# Role checkers
manager_hr_only = RoleChecker(["manager", "hr_officer"])
factory_staff_only = RoleChecker(["manager", "hr_officer", "supervisor"])

@router.post("/", response_model=WorkerResponse, status_code=status.HTTP_201_CREATED)
def create_new_worker(
    worker: WorkerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_hr_only)
):
    from app.models.worker import Worker
    existing = db.query(Worker).filter(Worker.employee_no == worker.employee_no).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Employee number already exists"
        )
    return crud_worker.create_worker(db=db, worker=worker)

@router.get("/", response_model=List[WorkerResponse])
def read_workers(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    department: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(factory_staff_only)
):
    return crud_worker.get_workers(
        db=db, skip=skip, limit=limit, search=search, department=department
    )

@router.get("/{worker_id}", response_model=WorkerResponse)
def read_single_worker(
    worker_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(factory_staff_only)
):
    db_worker = crud_worker.get_worker(db=db, worker_id=worker_id)
    if not db_worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Worker not found"
        )
    return db_worker

@router.put("/{worker_id}", response_model=WorkerResponse)
def update_existing_worker(
    worker_id: int,
    worker_update: WorkerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_hr_only)
):
    if worker_update.employee_no is not None:
        from app.models.worker import Worker
        existing = db.query(Worker).filter(
            Worker.employee_no == worker_update.employee_no,
            Worker.worker_id != worker_id
        ).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Employee number already exists"
            )

    db_worker = crud_worker.update_worker(
        db=db, worker_id=worker_id, worker_update=worker_update
    )
    if not db_worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Worker not found"
        )
    return db_worker

@router.delete("/{worker_id}")
def delete_existing_worker(
    worker_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_hr_only)
):
    db_worker = crud_worker.delete_worker(db=db, worker_id=worker_id)
    if not db_worker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Worker not found"
        )
    return {"message": "Worker successfully deleted", "worker_id": worker_id}
