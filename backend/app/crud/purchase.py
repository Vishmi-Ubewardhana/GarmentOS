from sqlalchemy.orm import Session
from sqlalchemy import func
from typing import List, Optional
from datetime import datetime, date
from uuid import UUID

from app.models.purchase_order import PurchaseOrder
from app.models.purchase_order_item import PurchaseOrderItem
from app.models.purchase_receipt import PurchaseReceipt
from app.models.purchase_payment import PurchasePayment
from app.models.inventory_item import InventoryItem
from app.models.inventory_transaction import InventoryTransaction
from app.schemas.purchase import PurchaseOrderCreate, PurchaseOrderUpdate, PurchaseReceiptCreate, PurchasePaymentCreate

def get_purchase_order(db: Session, po_id: UUID) -> PurchaseOrder | None:
    return db.query(PurchaseOrder).filter(PurchaseOrder.id == po_id).first()

def get_purchase_orders(
    db: Session,
    skip: int = 0,
    limit: int = 100,
    supplier_id: Optional[UUID] = None,
    status: Optional[str] = None,
    payment_status: Optional[str] = None,
    search: Optional[str] = None
) -> List[PurchaseOrder]:
    query = db.query(PurchaseOrder)
    
    if supplier_id:
        query = query.filter(PurchaseOrder.supplier_id == supplier_id)
    if status:
        query = query.filter(PurchaseOrder.status == status)
    if payment_status:
        query = query.filter(PurchaseOrder.payment_status == payment_status)
    if search:
        query = query.filter(PurchaseOrder.po_number.ilike(f"%{search}%"))
        
    return query.order_by(PurchaseOrder.created_at.desc()).offset(skip).limit(limit).all()

def create_purchase_order(db: Session, po_in: PurchaseOrderCreate, user_id: UUID) -> PurchaseOrder:
    # 1. Generate PO Number
    today_str = date.today().strftime("%Y%m%d")
    count = db.query(PurchaseOrder).filter(PurchaseOrder.po_number.like(f"PO-{today_str}-%")).count()
    po_number = f"PO-{today_str}-{(count + 1):04d}"

    # 2. Create PO Header
    db_po = PurchaseOrder(
        po_number=po_number,
        supplier_id=po_in.supplier_id,
        expected_date=po_in.expected_date,
        remarks=po_in.remarks,
        status="Draft",
        payment_status="Unpaid",
        created_by=user_id,
        total_amount=0.0
    )
    db.add(db_po)
    db.commit()
    db.refresh(db_po)

    # 3. Create PO Items and calculate total
    total_amount = 0.0
    for item in po_in.items:
        subtotal = (item.quantity * item.unit_price) - item.discount
        db_item = PurchaseOrderItem(
            purchase_order_id=db_po.id,
            inventory_item_id=item.inventory_item_id,
            quantity=item.quantity,
            received_quantity=0.0,
            unit_price=item.unit_price,
            discount=item.discount,
            subtotal=subtotal
        )
        db.add(db_item)
        total_amount += subtotal

    db_po.total_amount = total_amount
    db.commit()
    db.refresh(db_po)
    return db_po

def update_purchase_order(db: Session, po_id: UUID, po_update: PurchaseOrderUpdate) -> PurchaseOrder | None:
    db_po = get_purchase_order(db, po_id)
    if not db_po:
        return None
    
    update_data = po_update.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(db_po, key, value)
        
    db.commit()
    db.refresh(db_po)
    return db_po

def approve_purchase_order(db: Session, po_id: UUID, user_id: UUID) -> PurchaseOrder | None:
    db_po = get_purchase_order(db, po_id)
    if not db_po:
        return None
    db_po.status = "Approved"
    db_po.approved_by = user_id
    db_po.approved_date = datetime.now()
    db.commit()
    db.refresh(db_po)
    return db_po

def reject_purchase_order(db: Session, po_id: UUID, user_id: UUID, remarks: Optional[str] = None) -> PurchaseOrder | None:
    db_po = get_purchase_order(db, po_id)
    if not db_po:
        return None
    db_po.status = "Cancelled"
    db_po.approved_by = user_id
    db_po.approved_date = datetime.now()
    if remarks:
        db_po.remarks = (db_po.remarks or "") + f"\nRejection Remarks: {remarks}"
    db.commit()
    db.refresh(db_po)
    return db_po

def log_purchase_receipt(db: Session, po_id: UUID, receipt_in: PurchaseReceiptCreate, user_id: UUID) -> PurchaseReceipt | None:
    db_po = get_purchase_order(db, po_id)
    if not db_po:
        return None

    # Create receipt record
    db_receipt = PurchaseReceipt(
        purchase_order_id=po_id,
        received_by=user_id,
        remarks=receipt_in.remarks
    )
    db.add(db_receipt)
    db.commit()
    db.refresh(db_receipt)

    # Process items receiving
    items_received_map = {item["item_id"]: item["quantity"] for item in receipt_in.items}
    
    for item in db_po.items:
        # Check if this item is in the received batch (match by purchase_order_items.id)
        po_item_id_str = str(item.id)
        if po_item_id_str in items_received_map:
            qty_received = float(items_received_map[po_item_id_str])
            if qty_received <= 0:
                continue
                
            # 1. Update received quantity in PO item
            item.received_quantity += qty_received
            
            # 2. Increment stock of inventory item
            db_inv = db.query(InventoryItem).filter(InventoryItem.id == item.inventory_item_id).first()
            if db_inv:
                db_inv.current_stock += int(qty_received)
                
                # 3. Create Inventory transaction log
                db_tx = InventoryTransaction(
                    inventory_id=db_inv.id,
                    transaction_type="IN",
                    quantity=int(qty_received),
                    reference_type="Purchase",
                    reference_id=db_po.po_number,
                    remarks=f"PO Receiving: {receipt_in.remarks or ''}",
                    created_by=user_id
                )
                db.add(db_tx)

    # Recalculate PO Status
    all_completed = True
    any_received = False
    for item in db_po.items:
        if item.received_quantity >= item.quantity:
            any_received = True
        elif item.received_quantity > 0:
            all_completed = False
            any_received = True
        else:
            all_completed = False
            
    if all_completed:
        db_po.status = "Completed"
    elif any_received:
        db_po.status = "Partially Received"
    else:
        db_po.status = "Ordered"

    db.commit()
    db.refresh(db_po)
    return db_receipt

def log_purchase_payment(db: Session, po_id: UUID, payment_in: PurchasePaymentCreate) -> PurchasePayment | None:
    db_po = get_purchase_order(db, po_id)
    if not db_po:
        return None

    db_payment = PurchasePayment(
        purchase_order_id=po_id,
        amount=payment_in.amount,
        payment_method=payment_in.payment_method,
        transaction_reference=payment_in.transaction_reference,
        status=payment_in.status or "Completed"
    )
    db.add(db_payment)
    db.commit()
    db.refresh(db_payment)

    # Recalculate payment status
    total_paid = sum(p.amount for p in db_po.payments if p.status == "Completed")
    if total_paid >= db_po.total_amount:
        db_po.payment_status = "Paid"
    elif total_paid > 0:
        db_po.payment_status = "Partially Paid"
    else:
        db_po.payment_status = "Unpaid"

    db.commit()
    db.refresh(db_po)
    return db_payment
