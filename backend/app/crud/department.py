from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.department import Department
from app.schemas.department import DepartmentCreate, DepartmentUpdate

def get_department(db: Session, department_id: int) -> Department | None:
    return db.query(Department).filter(Department.department_id == department_id).first()

def get_department_by_name(db: Session, name: str) -> Department | None:
    return db.query(Department).filter(Department.department_name.ilike(name)).first()

def get_department_by_code(db: Session, code: str) -> Department | None:
    return db.query(Department).filter(Department.department_code.ilike(code)).first()

def get_departments(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    active_only: bool = False,
    search: str = None
):
    query = db.query(Department)
    if active_only:
        query = query.filter(Department.is_active == True)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Department.department_name.ilike(search_filter),
                Department.department_code.ilike(search_filter),
                Department.manager_name.ilike(search_filter),
                Department.location.ilike(search_filter)
            )
        )
    return query.order_by(Department.department_name.asc()).offset(skip).limit(limit).all()

def create_department(db: Session, department: DepartmentCreate) -> Department:
    db_department = Department(**department.model_dump())
    db.add(db_department)
    db.commit()
    db.refresh(db_department)
    return db_department

def update_department(db: Session, department_id: int, department_update: DepartmentUpdate) -> Department | None:
    db_department = get_department(db, department_id)
    if not db_department:
        return None
    
    update_data = department_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_department, key, value)
        
    db.commit()
    db.refresh(db_department)
    return db_department

def delete_department(db: Session, department_id: int):
    db_department = get_department(db, department_id)
    if not db_department:
        return False, None, "Department not found"
        
    # Check if any workers are assigned to this department
    if len(db_department.workers) > 0:
        return False, db_department, "Cannot delete department: workers are currently assigned to it"
        
    db.delete(db_department)
    db.commit()
    return True, db_department, "Department successfully deleted"
