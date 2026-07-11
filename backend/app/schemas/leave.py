from datetime import date, datetime
from pydantic import BaseModel, Field, ConfigDict, field_validator
from typing import Optional
from uuid import UUID

# Mini schemas for responses
class WorkerMini(BaseModel):
    worker_id: int
    employee_no: str
    first_name: str
    last_name: str
    department: str
    designation: str

    model_config = ConfigDict(from_attributes=True)

class UserMini(BaseModel):
    id: UUID
    email: str
    role: str

    model_config = ConfigDict(from_attributes=True)

class LeaveBase(BaseModel):
    leave_type: str = Field(..., max_length=50)
    start_date: date
    end_date: date
    reason: Optional[str] = None
    attachment: Optional[str] = Field(None, max_length=255)

    @field_validator("end_date")
    @classmethod
    def validate_dates(cls, v: date, info) -> date:
        if "start_date" in info.data and v < info.data["start_date"]:
            raise ValueError("End date must be on or after start date")
        return v

class LeaveCreate(LeaveBase):
    worker_id: Optional[int] = None  # If applied by Worker themselves, can be null and set by route. If HR, they can specify.

class LeaveUpdate(BaseModel):
    leave_type: Optional[str] = Field(None, max_length=50)
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    reason: Optional[str] = None
    attachment: Optional[str] = Field(None, max_length=255)
    status: Optional[str] = Field(None, max_length=30)  # pending, approved, rejected, cancelled

class LeaveResponse(LeaveBase):
    leave_id: int
    worker_id: int
    total_days: int
    status: str
    approved_by: Optional[UUID] = None
    applied_date: datetime
    approved_date: Optional[datetime] = None
    worker: Optional[WorkerMini] = None
    approver: Optional[UserMini] = None

    model_config = ConfigDict(from_attributes=True)
