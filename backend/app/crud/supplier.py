from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from uuid import UUID

from app.models.supplier import Supplier
from app.schemas.supplier import SupplierCreate, SupplierUpdate, SupplierRate

def get_supplier(db: Session, supplier_id: UUID) -> Supplier | None:
    return db.query(Supplier).filter(Supplier.id == supplier_id).first()

def get_suppliers(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    status: Optional[str] = None,
    country: Optional[str] = None,
    active_only: bool = True
) -> List[Supplier]:
    query = db.query(Supplier)
    
    if active_only:
        query = query.filter(Supplier.is_active == True)
        
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                Supplier.supplier_code.ilike(search_filter),
                Supplier.company_name.ilike(search_filter),
                Supplier.contact_person.ilike(search_filter),
                Supplier.email.ilike(search_filter),
                Supplier.phone.ilike(search_filter)
            )
        )
        
    if status:
        query = query.filter(Supplier.status.ilike(status))
        
    if country:
        query = query.filter(Supplier.country.ilike(country))
        
    return query.order_by(Supplier.company_name).offset(skip).limit(limit).all()

def create_supplier(db: Session, supplier: SupplierCreate) -> Supplier:
    db_supplier = Supplier(
        supplier_code=supplier.supplier_code,
        company_name=supplier.company_name,
        contact_person=supplier.contact_person,
        phone=supplier.phone,
        telephone=supplier.telephone,
        email=supplier.email,
        address=supplier.address,
        city=supplier.city,
        country=supplier.country,
        tax_number=supplier.tax_number,
        payment_terms=supplier.payment_terms,
        currency=supplier.currency,
        notes=supplier.notes,
        is_active=True,
        # Legacy compatibility backfills
        name=supplier.company_name,
        contact_info=f"Person: {supplier.contact_person or ''}, Phone: {supplier.phone or ''}, Email: {supplier.email or ''}"
    )
    db.add(db_supplier)
    db.commit()
    db.refresh(db_supplier)
    return db_supplier

def update_supplier(db: Session, supplier_id: UUID, supplier_update: SupplierUpdate) -> Supplier | None:
    db_supplier = get_supplier(db, supplier_id)
    if not db_supplier:
        return None
        
    update_data = supplier_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_supplier, key, value)
        
    # Sync legacy backfills if key fields change
    if "company_name" in update_data:
        db_supplier.name = db_supplier.company_name
        
    if "contact_person" in update_data or "phone" in update_data or "email" in update_data:
        db_supplier.contact_info = f"Person: {db_supplier.contact_person or ''}, Phone: {db_supplier.phone or ''}, Email: {db_supplier.email or ''}"
        
    db.commit()
    db.refresh(db_supplier)
    return db_supplier

def rate_supplier(db: Session, supplier_id: UUID, rating: SupplierRate) -> Supplier | None:
    db_supplier = get_supplier(db, supplier_id)
    if not db_supplier:
        return None
        
    db_supplier.rating_quality = rating.rating_quality
    db_supplier.rating_speed = rating.rating_speed
    db_supplier.rating_communication = rating.rating_communication
    db_supplier.rating_pricing = rating.rating_pricing
    db_supplier.rating_packaging = rating.rating_packaging
    
    # Calculate average score out of 5
    db_supplier.rating = round(
        (rating.rating_quality + rating.rating_speed + rating.rating_communication + rating.rating_pricing + rating.rating_packaging) / 5.0, 
        2
    )
    db_supplier.average_score = db_supplier.rating # Keep both columns synced
    
    db.commit()
    db.refresh(db_supplier)
    return db_supplier

def soft_delete_supplier(db: Session, supplier_id: UUID) -> Supplier | None:
    db_supplier = get_supplier(db, supplier_id)
    if not db_supplier:
        return None
    db_supplier.is_active = False
    db_supplier.status = "Inactive"
    db.commit()
    db.refresh(db_supplier)
    return db_supplier
