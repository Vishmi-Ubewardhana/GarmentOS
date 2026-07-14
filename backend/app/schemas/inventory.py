from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from uuid import UUID

# Mini schemas for responses
class SupplierMini(BaseModel):
    id: UUID
    name: str

    model_config = ConfigDict(from_attributes=True)

class UserMini(BaseModel):
    id: UUID
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)

# Inventory Item schemas
class InventoryItemBase(BaseModel):
    item_code: str = Field(..., max_length=50)
    item_name: str = Field(..., max_length=200)
    category_id: str = Field(..., max_length=50)
    unit: str = Field(..., max_length=20)
    minimum_stock: int = Field(0, ge=0)
    cost_price: float = Field(..., ge=0.0)
    warehouse_id: Optional[str] = Field(None, max_length=100)
    supplier_id: Optional[UUID] = None

class InventoryItemCreate(InventoryItemBase):
    current_stock: Optional[int] = Field(0, ge=0)

class InventoryItemUpdate(BaseModel):
    item_code: Optional[str] = Field(None, max_length=50)
    item_name: Optional[str] = Field(None, max_length=200)
    category_id: Optional[str] = Field(None, max_length=50)
    unit: Optional[str] = Field(None, max_length=20)
    minimum_stock: Optional[int] = Field(None, ge=0)
    cost_price: Optional[float] = Field(None, ge=0.0)
    warehouse_id: Optional[str] = Field(None, max_length=100)
    supplier_id: Optional[UUID] = None
    is_active: Optional[bool] = None

class InventoryItemResponse(InventoryItemBase):
    id: int
    current_stock: int
    is_active: bool
    created_at: datetime
    supplier: Optional[SupplierMini] = None

    model_config = ConfigDict(from_attributes=True)

# Transaction schemas
class StockTransactionCreate(BaseModel):
    transaction_type: str = Field(..., max_length=20)  # IN, OUT, ADJUSTMENT, RETURN
    quantity: int = Field(..., gt=0)
    reference_type: Optional[str] = Field(None, max_length=50)
    reference_id: Optional[str] = Field(None, max_length=50)
    remarks: Optional[str] = None

class InventoryItemMini(BaseModel):
    id: int
    item_code: str
    item_name: str
    unit: str

    model_config = ConfigDict(from_attributes=True)

class InventoryTransactionResponse(BaseModel):
    id: int
    inventory_id: int
    transaction_type: str
    quantity: int
    reference_type: Optional[str] = None
    reference_id: Optional[str] = None
    remarks: Optional[str] = None
    created_by: Optional[UUID] = None
    created_at: datetime
    item: Optional[InventoryItemMini] = None
    creator: Optional[UserMini] = None

    model_config = ConfigDict(from_attributes=True)
