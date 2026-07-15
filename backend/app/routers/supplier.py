from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from uuid import UUID

from app.database import get_db
from app.schemas.supplier import (
    SupplierCreate,
    SupplierUpdate,
    SupplierRate,
    SupplierResponse
)
from app.crud import supplier as crud_supplier
from app.auth.deps import RoleChecker
from app.models.user import User

router = APIRouter()

# Role permissions
manager_only = RoleChecker(["manager"])
write_staff = RoleChecker(["manager", "store_keeper"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper", "worker"])

@router.post("/", response_model=SupplierResponse, status_code=status.HTTP_201_CREATED)
def create_new_supplier(
    supplier: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    from app.models.supplier import Supplier
    existing = db.query(Supplier).filter(
        Supplier.supplier_code == supplier.supplier_code
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Supplier code '{supplier.supplier_code}' already exists"
        )
    return crud_supplier.create_supplier(db=db, supplier=supplier)

@router.get("/", response_model=List[SupplierResponse])
def list_suppliers(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    status: Optional[str] = None,
    country: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    # Returns both active and inactive
    return crud_supplier.get_suppliers(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        status=status,
        country=country,
        active_only=False
    )

@router.get("/search", response_model=List[SupplierResponse])
def search_suppliers(
    q: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    return crud_supplier.get_suppliers(db=db, search=q, active_only=False)

@router.get("/active", response_model=List[SupplierResponse])
def active_suppliers(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    return crud_supplier.get_suppliers(db=db, active_only=True)

@router.get("/inactive", response_model=List[SupplierResponse])
def inactive_suppliers(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    from app.models.supplier import Supplier
    return db.query(Supplier).filter(Supplier.is_active == False).all()

@router.get("/{supplier_id}", response_model=SupplierResponse)
def read_supplier(
    supplier_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    db_supplier = crud_supplier.get_supplier(db, supplier_id=supplier_id)
    if not db_supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found"
        )
    return db_supplier

@router.put("/{supplier_id}", response_model=SupplierResponse)
def update_supplier(
    supplier_id: UUID,
    supplier_update: SupplierUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    db_supplier = crud_supplier.update_supplier(db, supplier_id=supplier_id, supplier_update=supplier_update)
    if not db_supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found"
        )
    return db_supplier

@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    db_supplier = crud_supplier.soft_delete_supplier(db, supplier_id=supplier_id)
    if not db_supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found"
        )
    return {"message": "Supplier marked as inactive"}

@router.put("/{supplier_id}/rate", response_model=SupplierResponse)
def rate_supplier_performance(
    supplier_id: UUID,
    rating: SupplierRate,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    db_supplier = crud_supplier.rate_supplier(db, supplier_id=supplier_id, rating=rating)
    if not db_supplier:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Supplier not found"
        )
    return db_supplier
