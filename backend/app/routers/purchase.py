from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from uuid import UUID
from datetime import date, datetime

from app.database import get_db
from app.schemas.purchase import (
    PurchaseOrderCreate,
    PurchaseOrderUpdate,
    PurchaseOrderResponse,
    PurchaseOrderItemCreate,
    PurchaseOrderItemResponse,
    PurchaseReceiptCreate,
    PurchaseReceiptResponse,
    PurchasePaymentCreate,
    PurchasePaymentResponse,
    PurchaseOrderItemBase
)
from app.crud import purchase as crud_purchase
from app.auth.deps import RoleChecker
from app.models.user import User
from app.models.purchase_order import PurchaseOrder
from app.models.purchase_order_item import PurchaseOrderItem
from app.models.purchase_receipt import PurchaseReceipt
from app.models.purchase_payment import PurchasePayment
from app.models.supplier import Supplier
from app.models.inventory_item import InventoryItem

router = APIRouter()

# Role permissions
manager_only = RoleChecker(["manager"])
write_staff = RoleChecker(["manager", "store_keeper"])
all_staff = RoleChecker(["manager", "hr_officer", "supervisor", "store_keeper", "worker"])

# --- Purchase Orders ---

@router.post("/purchase-orders", response_model=PurchaseOrderResponse, status_code=status.HTTP_201_CREATED)
def create_order(
    po_data: PurchaseOrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    return crud_purchase.create_purchase_order(db=db, po_in=po_data, user_id=current_user.id)

@router.get("/purchase-orders", response_model=List[PurchaseOrderResponse])
def list_orders(
    skip: int = 0,
    limit: int = 100,
    supplier_id: Optional[UUID] = None,
    status: Optional[str] = None,
    payment_status: Optional[str] = None,
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    pos = crud_purchase.get_purchase_orders(
        db=db,
        skip=skip,
        limit=limit,
        supplier_id=supplier_id,
        status=status,
        payment_status=payment_status,
        search=search
    )
    
    # Backfill details for response
    for po in pos:
        for item in po.items:
            # Query item code/name from inventory_items
            inv_item = db.query(InventoryItem).filter(InventoryItem.id == item.inventory_item_id).first()
            if inv_item:
                item.inventory_item_name = inv_item.item_name
                item.inventory_item_code = inv_item.item_code
        for rec in po.receipts:
            if rec.receiver:
                rec.receiver_email = rec.receiver.email
    return pos

@router.get("/purchase-orders/dashboard")
def get_purchase_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    pending = db.query(PurchaseOrder).filter(PurchaseOrder.status.in_(["Pending Approval", "Approved", "Ordered", "Partially Received"])).count()
    completed = db.query(PurchaseOrder).filter(PurchaseOrder.status == "Completed").count()
    cancelled = db.query(PurchaseOrder).filter(PurchaseOrder.status == "Cancelled").count()
    
    today_start = date.today()
    month_start = date.today().replace(day=1)
    
    today_purchases_res = db.query(func.sum(PurchaseOrder.total_amount)).filter(
        PurchaseOrder.order_date == today_start,
        PurchaseOrder.status != "Cancelled"
    ).scalar()
    today_purchases = float(today_purchases_res) if today_purchases_res is not None else 0.0

    monthly_purchases_res = db.query(func.sum(PurchaseOrder.total_amount)).filter(
        PurchaseOrder.order_date >= month_start,
        PurchaseOrder.status != "Cancelled"
    ).scalar()
    monthly_purchases = float(monthly_purchases_res) if monthly_purchases_res is not None else 0.0
    
    # Top Suppliers: Group POs by supplier and sum total_amount
    top_res = db.query(
        PurchaseOrder.supplier_id,
        func.sum(PurchaseOrder.total_amount).label("total_spent"),
        func.count(PurchaseOrder.id).label("order_count")
    ).filter(PurchaseOrder.status != "Cancelled").group_by(PurchaseOrder.supplier_id).order_by(func.sum(PurchaseOrder.total_amount).desc()).limit(5).all()
    
    top_suppliers = []
    for r in top_res:
        supplier = db.query(Supplier).filter(Supplier.id == r[0]).first()
        if supplier:
            top_suppliers.append({
                "supplier_name": supplier.company_name,
                "supplier_code": supplier.supplier_code,
                "total_spent": float(r[1]),
                "order_count": int(r[2])
            })
            
    return {
        "pending_orders": pending,
        "completed_orders": completed,
        "cancelled_orders": cancelled,
        "today_purchases": today_purchases,
        "monthly_purchases": monthly_purchases,
        "top_suppliers": top_suppliers
    }

@router.get("/purchase-orders/{po_id}", response_model=PurchaseOrderResponse)
def read_order(
    po_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    po = crud_purchase.get_purchase_order(db, po_id=po_id)
    if not po:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Purchase order not found")
        
    # Backfill details
    for item in po.items:
        inv_item = db.query(InventoryItem).filter(InventoryItem.id == item.inventory_item_id).first()
        if inv_item:
            item.inventory_item_name = inv_item.item_name
            item.inventory_item_code = inv_item.item_code
    for rec in po.receipts:
        if rec.receiver:
            rec.receiver_email = rec.receiver.email
            
    return po

@router.put("/purchase-orders/{po_id}", response_model=PurchaseOrderResponse)
def update_order(
    po_id: UUID,
    po_update: PurchaseOrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    po = crud_purchase.update_purchase_order(db, po_id=po_id, po_update=po_update)
    if not po:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Purchase order not found")
    return po

@router.delete("/purchase-orders/{po_id}")
def delete_order(
    po_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    po = crud_purchase.get_purchase_order(db, po_id=po_id)
    if not po:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Purchase order not found")
    db.delete(po)
    db.commit()
    return {"message": "Purchase order deleted successfully"}

# --- Purchase Items ---

@router.post("/purchase-order-items", response_model=PurchaseOrderItemResponse)
def add_po_item(
    item_in: PurchaseOrderItemCreate,
    purchase_order_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    po = crud_purchase.get_purchase_order(db, po_id=purchase_order_id)
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
        
    subtotal = (item_in.quantity * item_in.unit_price) - item_in.discount
    db_item = PurchaseOrderItem(
        purchase_order_id=purchase_order_id,
        inventory_item_id=item_in.inventory_item_id,
        quantity=item_in.quantity,
        unit_price=item_in.unit_price,
        discount=item_in.discount,
        subtotal=subtotal
    )
    db.add(db_item)
    
    # Recalculate PO total
    po.total_amount += subtotal
    db.commit()
    db.refresh(db_item)
    return db_item

@router.put("/purchase-order-items/{item_id}", response_model=PurchaseOrderItemResponse)
def update_po_item(
    item_id: UUID,
    item_in: PurchaseOrderItemBase,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    db_item = db.query(PurchaseOrderItem).filter(PurchaseOrderItem.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    po = db_item.purchase_order
    diff = ((item_in.quantity * item_in.unit_price) - item_in.discount) - db_item.subtotal
    
    db_item.quantity = item_in.quantity
    db_item.unit_price = item_in.unit_price
    db_item.discount = item_in.discount
    db_item.subtotal = (item_in.quantity * item_in.unit_price) - item_in.discount
    
    po.total_amount += diff
    db.commit()
    db.refresh(db_item)
    return db_item

@router.delete("/purchase-order-items/{item_id}")
def delete_po_item(
    item_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    db_item = db.query(PurchaseOrderItem).filter(PurchaseOrderItem.id == item_id).first()
    if not db_item:
        raise HTTPException(status_code=404, detail="Item not found")
        
    po = db_item.purchase_order
    po.total_amount -= db_item.subtotal
    db.delete(db_item)
    db.commit()
    return {"message": "Line item removed"}

# --- Goods Receiving ---

@router.post("/purchase-orders/{id}/receive", response_model=PurchaseReceiptResponse)
def receive_goods(
    id: UUID,
    receipt_data: PurchaseReceiptCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(write_staff)
):
    receipt = crud_purchase.log_purchase_receipt(db=db, po_id=id, receipt_in=receipt_data, user_id=current_user.id)
    if not receipt:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return receipt

# --- Approvals ---

@router.post("/purchase-orders/{id}/approve", response_model=PurchaseOrderResponse)
def approve_po(
    id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    po = crud_purchase.approve_purchase_order(db=db, po_id=id, user_id=current_user.id)
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return po

@router.post("/purchase-orders/{id}/reject", response_model=PurchaseOrderResponse)
def reject_po(
    id: UUID,
    remarks: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    po = crud_purchase.reject_purchase_order(db=db, po_id=id, user_id=current_user.id, remarks=remarks)
    if not po:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return po

# --- Payments ---

@router.post("/purchase-payments", response_model=PurchasePaymentResponse)
def create_payment(
    payment_data: PurchasePaymentCreate,
    purchase_order_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(manager_only)
):
    payment = crud_purchase.log_purchase_payment(db=db, po_id=purchase_order_id, payment_in=payment_data)
    if not payment:
        raise HTTPException(status_code=404, detail="Purchase order not found")
    return payment

@router.get("/purchase-payments", response_model=List[PurchasePaymentResponse])
def list_payments(
    purchase_order_id: Optional[UUID] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(all_staff)
):
    query = db.query(PurchasePayment)
    if purchase_order_id:
        query = query.filter(PurchasePayment.purchase_order_id == purchase_order_id)
    return query.order_by(PurchasePayment.created_at.desc()).all()
