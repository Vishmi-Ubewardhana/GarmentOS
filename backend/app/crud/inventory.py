from sqlalchemy.orm import Session
from sqlalchemy import or_
from typing import List, Optional
from uuid import UUID
from datetime import date

from app.models.inventory_item import InventoryItem
from app.models.inventory_transaction import InventoryTransaction
from app.schemas.inventory import InventoryItemCreate, InventoryItemUpdate, StockTransactionCreate

def get_inventory_item(db: Session, item_id: int) -> InventoryItem | None:
    return db.query(InventoryItem).filter(InventoryItem.id == item_id, InventoryItem.is_active == True).first()

def get_inventory_items(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    search: Optional[str] = None,
    category_id: Optional[str] = None,
    low_stock: bool = False,
    warehouse_id: Optional[str] = None
) -> List[InventoryItem]:
    query = db.query(InventoryItem).filter(InventoryItem.is_active == True)
    
    if search:
        search_filter = f"%{search}%"
        query = query.filter(
            or_(
                InventoryItem.item_code.ilike(search_filter),
                InventoryItem.item_name.ilike(search_filter)
            )
        )
        
    if category_id:
        query = query.filter(InventoryItem.category_id.ilike(category_id))
        
    if warehouse_id:
        query = query.filter(InventoryItem.warehouse_id.ilike(warehouse_id))
        
    if low_stock:
        query = query.filter(InventoryItem.current_stock <= InventoryItem.minimum_stock)
        
    return query.order_by(InventoryItem.item_code).offset(skip).limit(limit).all()

def create_inventory_item(db: Session, item: InventoryItemCreate) -> InventoryItem:
    db_item = InventoryItem(
        item_code=item.item_code,
        item_name=item.item_name,
        category_id=item.category_id,
        unit=item.unit,
        minimum_stock=item.minimum_stock,
        current_stock=item.current_stock or 0,
        cost_price=item.cost_price,
        warehouse_id=item.warehouse_id,
        supplier_id=item.supplier_id,
        is_active=True
    )
    db.add(db_item)
    db.commit()
    db.refresh(db_item)
    
    # If initial stock > 0, log an initial stock transaction
    if db_item.current_stock > 0:
        db_transaction = InventoryTransaction(
            inventory_id=db_item.id,
            transaction_type="IN",
            quantity=db_item.current_stock,
            reference_type="Initial Stock",
            remarks="Initial inventory setup",
            created_by=None
        )
        db.add(db_transaction)
        db.commit()
        
    return db_item

def update_inventory_item(db: Session, item_id: int, item_update: InventoryItemUpdate) -> InventoryItem | None:
    db_item = get_inventory_item(db, item_id)
    if not db_item:
        return None
        
    update_data = item_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_item, key, value)
        
    db.commit()
    db.refresh(db_item)
    return db_item

def create_stock_transaction(
    db: Session, 
    item_id: int, 
    transaction: StockTransactionCreate, 
    user_id: Optional[UUID]
) -> InventoryTransaction:
    db_item = get_inventory_item(db, item_id)
    if not db_item:
        raise ValueError("Inventory item not found or inactive")
        
    t_type = transaction.transaction_type.upper()
    qty = transaction.quantity
    
    # Determine stock delta
    if t_type in ["IN", "RETURN"]:
        delta = abs(qty)
    elif t_type == "OUT":
        delta = -abs(qty)
    elif t_type == "ADJUSTMENT":
        delta = qty  # Adjustments can be positive or negative
    else:
        raise ValueError(f"Invalid transaction type: {transaction.transaction_type}")
        
    # Check if stock goes negative
    if db_item.current_stock + delta < 0:
        raise ValueError(f"Insufficient stock. Current: {db_item.current_stock}, requested adjustment: {delta}")
        
    # Update current stock
    db_item.current_stock += delta
    
    # Log the transaction record
    db_transaction = InventoryTransaction(
        inventory_id=item_id,
        transaction_type=t_type,
        quantity=qty,
        reference_type=transaction.reference_type,
        reference_id=transaction.reference_id,
        remarks=transaction.remarks,
        created_by=user_id
    )
    
    db.add(db_transaction)
    db.commit()
    db.refresh(db_transaction)
    return db_transaction

def get_item_transactions(db: Session, item_id: int) -> List[InventoryTransaction]:
    return db.query(InventoryTransaction).filter(
        InventoryTransaction.inventory_id == item_id
    ).order_by(InventoryTransaction.created_at.desc()).all()
