from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from uuid import UUID
from app.schemas.attendance import WorkerMini

class PayrollBase(BaseModel):
    worker_id: int
    month: str = Field(..., example="2026-08")  # YYYY-MM
    basic: float = Field(..., ge=0)
    incentive: float = Field(0.0, ge=0)
    overtime_pay: float = Field(0.0, ge=0)
    epf_employee: Optional[float] = Field(None, ge=0) # Auto-calculated if None (8%)
    epf_employer: Optional[float] = Field(None, ge=0) # Auto-calculated if None (12%)
    etf: Optional[float] = Field(None, ge=0)          # Auto-calculated if None (3%)
    gross: Optional[float] = Field(None, ge=0)
    net: Optional[float] = Field(None, ge=0)
    status: str = Field("draft", max_length=20)  # draft / approved / paid
    paid_date: Optional[date] = None

class PayrollCreate(PayrollBase):
    pass

class PayrollUpdate(BaseModel):
    basic: Optional[float] = Field(None, ge=0)
    incentive: Optional[float] = Field(None, ge=0)
    overtime_pay: Optional[float] = Field(None, ge=0)
    epf_employee: Optional[float] = Field(None, ge=0)
    epf_employer: Optional[float] = Field(None, ge=0)
    etf: Optional[float] = Field(None, ge=0)
    gross: Optional[float] = Field(None, ge=0)
    net: Optional[float] = Field(None, ge=0)
    status: Optional[str] = Field(None, max_length=20)
    paid_date: Optional[date] = None

class PayrollResponse(PayrollBase):
    id: UUID
    epf_employee: float
    epf_employer: float
    etf: float
    gross: float
    net: float
    worker: Optional[WorkerMini] = None

    model_config = ConfigDict(from_attributes=True)
