from datetime import date, time, datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional
from uuid import UUID

class AttendanceBase(BaseModel):
    worker_id: int
    date: date
    check_in: Optional[time] = None
    check_out: Optional[time] = None
    status: str = Field(..., max_length=20)  # present / absent / late / half-day / leave
    overtime_hours: Optional[float] = Field(0.00, ge=0.0)
    note: Optional[str] = None

class AttendanceCreate(AttendanceBase):
    pass

class AttendanceUpdate(BaseModel):
    worker_id: Optional[int] = None
    date: Optional[date] = None
    check_in: Optional[time] = None
    check_out: Optional[time] = None
    status: Optional[str] = Field(None, max_length=20)
    overtime_hours: Optional[float] = Field(None, ge=0.0)
    note: Optional[str] = None

class WorkerMini(BaseModel):
    worker_id: int
    employee_no: str
    first_name: str
    last_name: str
    department: str
    designation: str

    model_config = ConfigDict(from_attributes=True)

class AttendanceResponse(AttendanceBase):
    id: UUID
    created_at: datetime
    worker: Optional[WorkerMini] = None

    model_config = ConfigDict(from_attributes=True)
