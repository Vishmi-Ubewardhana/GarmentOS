from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from uuid import UUID
from app.schemas.supplier import SupplierResponse
from app.schemas.user import UserResponse

# 1. Purchase Order Item Schemas
class PurchaseOrderItemBase(BaseModel):
    inventory_item_id: int
    quantity: float
    unit_price: float
    discount: Optional[float] = 0.0

class PurchaseOrderItemCreate(PurchaseOrderItemBase):
    pass

class PurchaseOrderItemResponse(PurchaseOrderItemBase):
    id: UUID
    purchase_order_id: UUID
    received_quantity: float
    subtotal: float
    
    # Nested relations
    inventory_item_name: Optional[str] = None
    inventory_item_code: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

# 2. Purchase Receipt Schemas
class PurchaseReceiptBase(BaseModel):
    remarks: Optional[str] = None

class PurchaseReceiptCreate(BaseModel):
    items: List[dict] = Field(..., description="List of items: {'item_id': UUID, 'quantity': float}")
    remarks: Optional[str] = None

class PurchaseReceiptResponse(PurchaseReceiptBase):
    id: UUID
    purchase_order_id: UUID
    received_date: datetime
    received_by: Optional[UUID] = None
    created_at: datetime
    receiver_email: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)

# 3. Purchase Payment Schemas
class PurchasePaymentBase(BaseModel):
    amount: float
    payment_method: Optional[str] = Field(None, max_length=50)
    transaction_reference: Optional[str] = Field(None, max_length=100)
    status: Optional[str] = Field("Completed", max_length=30)

class PurchasePaymentCreate(PurchasePaymentBase):
    pass

class PurchasePaymentResponse(PurchasePaymentBase):
    id: UUID
    purchase_order_id: UUID
    payment_date: date
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

# 4. Purchase Order Schemas
class PurchaseOrderBase(BaseModel):
    supplier_id: UUID
    expected_date: Optional[date] = None
    remarks: Optional[str] = None

class PurchaseOrderCreate(PurchaseOrderBase):
    items: List[PurchaseOrderItemCreate]

class PurchaseOrderUpdate(BaseModel):
    expected_date: Optional[date] = None
    remarks: Optional[str] = None
    status: Optional[str] = None

class PurchaseOrderResponse(PurchaseOrderBase):
    id: UUID
    po_number: str
    total_amount: float
    status: str
    payment_status: str
    created_by: Optional[UUID] = None
    approved_by: Optional[UUID] = None
    approved_date: Optional[datetime] = None
    created_at: datetime

    # Relation models
    supplier: Optional[SupplierResponse] = None
    creator: Optional[UserResponse] = None
    approver: Optional[UserResponse] = None
    items: List[PurchaseOrderItemResponse] = []
    receipts: List[PurchaseReceiptResponse] = []
    payments: List[PurchasePaymentResponse] = []

    model_config = ConfigDict(from_attributes=True)

# 5. Purchase Dashboard Stats Schema
class PurchaseDashboardStats(BaseModel):
    pending_orders: int
    completed_orders: int
    cancelled_orders: int
    today_purchases: float
    monthly_purchases: float
    top_suppliers: List[dict]
