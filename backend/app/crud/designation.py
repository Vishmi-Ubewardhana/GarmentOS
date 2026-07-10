from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.models.designation import Designation
from app.schemas.designation import DesignationCreate, DesignationUpdate

def get_designation(db: Session, designation_id: int) -> Designation | None:
    return db.query(Designation).filter(Designation.designation_id == designation_id).first()

def get_designation_by_name(db: Session, name: str) -> Designation | None:
    return db.query(Designation).filter(Designation.designation_name.ilike(name)).first()

def get_designation_by_code(db: Session, code: str) -> Designation | None:
    return db.query(Designation).filter(Designation.designation_code.ilike(code)).first()

def get_designations(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    active_only: bool = False,
    department_id: int = None,
    search: str = None
):
    query = db.query(Designation)
    if active_only:
        query = query.filter(Designation.is_active == True)
    if department_id is not None:
        query = query.filter(Designation.department_id == department_id)
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Designation.designation_name.ilike(search_filter),
                Designation.designation_code.ilike(search_filter),
                Designation.description.ilike(search_filter)
            )
        )
    return query.order_by(Designation.designation_name.asc()).offset(skip).limit(limit).all()

def create_designation(db: Session, designation: DesignationCreate) -> Designation:
    db_designation = Designation(**designation.model_dump())
    db.add(db_designation)
    db.commit()
    db.refresh(db_designation)
    return db_designation

def update_designation(db: Session, designation_id: int, designation_update: DesignationUpdate) -> Designation | None:
    db_designation = get_designation(db, designation_id)
    if not db_designation:
        return None
    
    update_data = designation_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_designation, key, value)
        
    db.commit()
    db.refresh(db_designation)
    return db_designation

def delete_designation(db: Session, designation_id: int):
    db_designation = get_designation(db, designation_id)
    if not db_designation:
        return False, None, "Designation not found"
        
    # Constraint validation: check if workers belong to it
    if len(db_designation.workers) > 0:
        return False, db_designation, "Cannot delete designation: workers are currently assigned to it"
        
    db.delete(db_designation)
    db.commit()
    return True, db_designation, "Designation successfully deleted"
