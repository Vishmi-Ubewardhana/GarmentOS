from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.worker import Worker
from app.schemas.worker import WorkerCreate, WorkerUpdate

def get_worker(db: Session, worker_id: int):
    return db.query(Worker).filter(Worker.worker_id == worker_id).first()

def get_workers(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    search: str = None,
    department: str = None
):
    query = db.query(Worker)
    if department:
        query = query.filter(Worker.department == department)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Worker.first_name.ilike(search_filter),
                Worker.last_name.ilike(search_filter),
                Worker.employee_no.ilike(search_filter),
                Worker.designation.ilike(search_filter),
            )
        )
    return query.offset(skip).limit(limit).all()

def create_worker(db: Session, worker: WorkerCreate):
    db_worker = Worker(**worker.model_dump())
    db.add(db_worker)
    db.commit()
    db.refresh(db_worker)
    return db_worker

def update_worker(db: Session, worker_id: int, worker_update: WorkerUpdate):
    db_worker = get_worker(db, worker_id)
    if not db_worker:
        return None

    update_data = worker_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_worker, key, value)

    db.commit()
    db.refresh(db_worker)
    return db_worker

def delete_worker(db: Session, worker_id: int):
    db_worker = get_worker(db, worker_id)
    if not db_worker:
        return None

    db.delete(db_worker)
    db.commit()
    return db_worker
