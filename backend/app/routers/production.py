from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from typing import List, Optional
from datetime import date

from app.database import get_db
from app.schemas.production import (
    ProductCreate, ProductResponse,
    ProductionOrderCreate, ProductionOrderResponse,
    ProductionEntryCreate, ProductionEntryResponse,
    ProductionDashboard
)
from app.crud import production as crud_production
from app.auth.deps import RoleChecker
from app.models.user import User
from app.models.order import Order # Customer Order model

router = APIRouter()

# Access lists
manager_only = RoleChecker(["manager"])
manager_or_supervisor = RoleChecker(["manager", "supervisor"])
manager_or_storekeeper = RoleChecker(["manager", "store_keeper"])
manager_or_supervisor_or_storekeeper = RoleChecker(["manager", "supervisor", "store_keeper"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper"])

# --- Products Router ---
@router.post("/products", response_model=ProductResponse, status_code=status.HTTP_201_CREATED)
def add_product(schema: ProductCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_storekeeper)):
    return crud_production.create_product(db, schema)

@router.get("/products", response_model=List[ProductResponse])
def list_products(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_products(db)

# --- Customer Orders List (for mapping POs) ---
@router.get("/customer-orders")
def list_customer_orders(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    orders = db.query(Order).all()
    return [{"id": o.id, "buyer_name": o.buyer_name, "style_code": o.style_code, "total_qty": o.total_qty, "deadline": o.deadline, "status": o.status} for o in orders]

# --- Production Orders Router ---
@router.post("/", response_model=ProductionOrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(schema: ProductionOrderCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    return crud_production.create_production_order(db, schema, current_user.id)

@router.get("/", response_model=List[ProductionOrderResponse])
def get_orders(status: Optional[str] = None, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_production_orders(db, status)

@router.get("/dashboard", response_model=ProductionDashboard)
def get_dashboard(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_production_dashboard(db)

@router.get("/reports")
def get_reports(db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_production_reports(db)

@router.get("/{id}", response_model=ProductionOrderResponse)
def get_order(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    po = crud_production.get_production_order(db, id)
    if not po:
        raise HTTPException(status_code=404, detail="Production order not found")
    return po

@router.put("/{id}", response_model=ProductionOrderResponse)
def update_order(id: UUID, update_data: dict, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    po = crud_production.update_production_order(db, id, update_data)
    if not po:
        raise HTTPException(status_code=404, detail="Production order not found")
    return po

@router.delete("/{id}")
def delete_order(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(manager_only)):
    success = crud_production.delete_production_order(db, id)
    if not success:
        raise HTTPException(status_code=404, detail="Production order not found")
    return {"message": "Production order deleted successfully"}

# --- Production Entries Router ---
@router.post("/entries", response_model=ProductionEntryResponse, status_code=status.HTTP_201_CREATED)
async def create_entry(schema: ProductionEntryCreate, db: Session = Depends(get_db), current_user: User = Depends(manager_or_supervisor)):
    res = crud_production.create_production_entry(db, schema)
    
    # WebSocket Broadcast
    from app.routers.websocket import manager as ws_manager
    try:
        await ws_manager.broadcast({
            "event": "PRODUCTION_ENTRY_CREATED",
            "data": {
                "id": str(res.id),
                "production_line_id": res.production_line_id,
                "completed": res.completed,
                "target": res.target,
                "efficiency": float(res.efficiency or 0.0),
                "defect_qty": res.defect_qty
            }
        })
    except Exception:
        pass # Safeguard to make sure websocket errors don't crash main thread
        
    return res


@router.get("/{id}/entries", response_model=List[ProductionEntryResponse])
def get_entries(id: UUID, db: Session = Depends(get_db), current_user: User = Depends(all_staff)):
    return crud_production.get_production_entries(db, id)
