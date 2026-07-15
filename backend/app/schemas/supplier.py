from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from uuid import UUID

class SupplierBase(BaseModel):
    supplier_code: str = Field(..., max_length=100)
    company_name: str = Field(..., max_length=200)
    contact_person: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)
    telephone: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    country: Optional[str] = Field(None, max_length=100)
    tax_number: Optional[str] = Field(None, max_length=100)
    payment_terms: Optional[str] = Field(None, max_length=100)
    currency: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = None

class SupplierCreate(SupplierBase):
    pass

class SupplierUpdate(BaseModel):
    supplier_code: Optional[str] = Field(None, max_length=100)
    company_name: Optional[str] = Field(None, max_length=200)
    contact_person: Optional[str] = Field(None, max_length=100)
    phone: Optional[str] = Field(None, max_length=50)
    telephone: Optional[str] = Field(None, max_length=50)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = None
    city: Optional[str] = Field(None, max_length=100)
    country: Optional[str] = Field(None, max_length=100)
    tax_number: Optional[str] = Field(None, max_length=100)
    payment_terms: Optional[str] = Field(None, max_length=100)
    currency: Optional[str] = Field(None, max_length=20)
    notes: Optional[str] = None
    is_active: Optional[bool] = None

class SupplierRate(BaseModel):
    rating_quality: float = Field(..., ge=1.0, le=5.0)
    rating_speed: float = Field(..., ge=1.0, le=5.0)
    rating_communication: float = Field(..., ge=1.0, le=5.0)
    rating_pricing: float = Field(..., ge=1.0, le=5.0)
    rating_packaging: float = Field(..., ge=1.0, le=5.0)

class SupplierResponse(SupplierBase):
    id: UUID
    rating: float
    is_active: bool
    
    # Rating sub-criteria
    rating_quality: float
    rating_speed: float
    rating_communication: float
    rating_pricing: float
    rating_packaging: float

    # Legacy compat backfills
    name: Optional[str] = None
    contact_info: Optional[str] = None
    
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
