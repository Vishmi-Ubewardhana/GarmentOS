from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import Optional
from uuid import UUID

class SupplierBase(BaseModel):
    supplier_code: str = Field(..., max_length=50)
    company_name: str = Field(..., max_length=200)
    contact_person: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = None
    country: Optional[str] = Field(None, max_length=100)
    tax_number: Optional[str] = Field(None, max_length=50)
    payment_terms: Optional[str] = Field(None, max_length=50)
    status: Optional[str] = Field("Active", max_length=20)  # Active / Inactive

class SupplierCreate(SupplierBase):
    pass

class SupplierUpdate(BaseModel):
    supplier_code: Optional[str] = Field(None, max_length=50)
    company_name: Optional[str] = Field(None, max_length=200)
    contact_person: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = None
    country: Optional[str] = Field(None, max_length=100)
    tax_number: Optional[str] = Field(None, max_length=50)
    payment_terms: Optional[str] = Field(None, max_length=50)
    status: Optional[str] = Field(None, max_length=20)

class SupplierRate(BaseModel):
    rating_quality: float = Field(..., ge=1.0, le=5.0)
    rating_price: float = Field(..., ge=1.0, le=5.0)
    rating_delivery: float = Field(..., ge=1.0, le=5.0)
    rating_communication: float = Field(..., ge=1.0, le=5.0)

class SupplierResponse(SupplierBase):
    id: UUID
    name: Optional[str] = None  # Legacy compat
    contact_info: Optional[str] = None  # Legacy compat
    rating_quality: Optional[float] = None
    rating_price: Optional[float] = None
    rating_delivery: Optional[float] = None
    rating_communication: Optional[float] = None
    average_score: Optional[float] = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)

class SupplierPerformanceResponse(BaseModel):
    total_orders: int
    total_amount_paid: float
    pending_orders: int
    avg_delivery_time: float
    late_deliveries: int
