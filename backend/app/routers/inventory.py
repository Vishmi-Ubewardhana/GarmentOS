from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import date, datetime, time

from app.database import get_db
from app.schemas.inventory import (
    InventoryItemCreate,
    InventoryItemUpdate,
    InventoryItemResponse,
    StockTransactionCreate,
    InventoryTransactionResponse
)
from app.crud import inventory as crud_inventory
from app.auth.deps import RoleChecker
from app.models.user import User
from app.models.inventory_item import InventoryItem
from app.models.inventory_transaction import InventoryTransaction

router = APIRouter()

store_staff_only = RoleChecker(["manager", "hr_officer", "store_keeper"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper", "worker"])

@router.post("/items", response_model=InventoryItemResponse, status_code=status.HTTP_201_CREATED)
def create_item(
    item: InventoryItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(store_staff_only)
):
    from app.models.inventory_item import InventoryItem
    existing = db.query(InventoryItem).filter(
        InventoryItem.item_code == item.item_code,
        InventoryItem.is_active == True
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Item code '{item.item_code}' already exists"
        )
    return crud_inventory.create_inventory_item(db=db, item=item)

@router.get("/items", response_model=List[InventoryItemResponse])
def list_items(
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    category_id: Optional[str] = None,
    low_stock: bool = False,
    warehouse_id: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    return crud_inventory.get_inventory_items(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        category_id=category_id,
        low_stock=low_stock,
        warehouse_id=warehouse_id
    )

@router.get("/items/{item_id}", response_model=InventoryItemResponse)
def read_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    db_item = crud_inventory.get_inventory_item(db, item_id=item_id)
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found"
        )
    return db_item

@router.put("/items/{item_id}", response_model=InventoryItemResponse)
def update_item(
    item_id: int,
    item_update: InventoryItemUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(store_staff_only)
):
    db_item = crud_inventory.update_inventory_item(db, item_id=item_id, item_update=item_update)
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found"
        )
    return db_item

@router.delete("/items/{item_id}")
def delete_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(store_staff_only)
):
    db_item = crud_inventory.get_inventory_item(db, item_id=item_id)
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found"
        )
    # Soft delete
    db_item.is_active = False
    db.commit()
    return {"message": "Inventory item deleted successfully"}

@router.post("/items/{item_id}/transactions", response_model=InventoryTransactionResponse)
def create_transaction(
    item_id: int,
    transaction: StockTransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(store_staff_only)
):
    try:
        return crud_inventory.create_stock_transaction(
            db=db,
            item_id=item_id,
            transaction=transaction,
            user_id=current_user.id
        )
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e)
        )

@router.get("/items/{item_id}/transactions", response_model=List[InventoryTransactionResponse])
def get_transactions(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    db_item = crud_inventory.get_inventory_item(db, item_id=item_id)
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Inventory item not found"
        )
    return crud_inventory.get_item_transactions(db, item_id=item_id)

@router.get("/dashboard")
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    # Total active items
    total_items = db.query(InventoryItem).filter(InventoryItem.is_active == True).count()
    
    # Low stock count (excluding out of stock)
    low_stock = db.query(InventoryItem).filter(
        InventoryItem.is_active == True,
        InventoryItem.current_stock <= InventoryItem.minimum_stock,
        InventoryItem.current_stock > 0
    ).count()
    
    # Out of stock count
    out_of_stock = db.query(InventoryItem).filter(
        InventoryItem.is_active == True,
        InventoryItem.current_stock == 0
    ).count()
    
    # Valuation: sum(current_stock * cost_price)
    valuation_res = db.query(func.sum(InventoryItem.current_stock * InventoryItem.cost_price)).filter(
        InventoryItem.is_active == True
    ).scalar()
    total_valuation = float(valuation_res) if valuation_res is not None else 0.0
    
    # Today's transaction limits
    today_start = datetime.combine(date.today(), time.min)
    today_end = datetime.combine(date.today(), time.max)
    
    # Today's Stock In: IN + RETURN
    stock_in_res = db.query(func.sum(InventoryTransaction.quantity)).filter(
        InventoryTransaction.created_at >= today_start,
        InventoryTransaction.created_at <= today_end,
        InventoryTransaction.transaction_type.in_(["IN", "RETURN"])
    ).scalar()
    today_stock_in = int(stock_in_res) if stock_in_res is not None else 0
    
    # Today's Stock Out: OUT
    stock_out_res = db.query(func.sum(InventoryTransaction.quantity)).filter(
        InventoryTransaction.created_at >= today_start,
        InventoryTransaction.created_at <= today_end,
        InventoryTransaction.transaction_type == "OUT"
    ).scalar()
    today_stock_out = int(stock_out_res) if stock_out_res is not None else 0
    
    return {
        "total_items": total_items,
        "low_stock_items": low_stock,
        "out_of_stock_items": out_of_stock,
        "total_value": total_valuation,
        "today_stock_in": today_stock_in,
        "today_stock_out": today_stock_out
    }
