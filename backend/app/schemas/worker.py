from datetime import date
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional

class WorkerBase(BaseModel):
    employee_no: str = Field(..., max_length=50)
    first_name: str = Field(..., max_length=100)
    last_name: str = Field(..., max_length=100)
    gender: str = Field(..., max_length=20)  # Male/Female/Other
    date_of_birth: date
    phone: str = Field(..., max_length=30)
    email: Optional[str] = Field(None, max_length=100)
    address: str
    department_id: Optional[int] = None
    department: str = Field(..., max_length=100)
    designation_id: Optional[int] = None
    designation: str = Field(..., max_length=100)
    salary: float = Field(..., ge=0.0)
    join_date: date
    status: str = Field(..., max_length=20)  # Active/Inactive

class WorkerCreate(WorkerBase):
    pass

class WorkerUpdate(BaseModel):
    employee_no: Optional[str] = Field(None, max_length=50)
    first_name: Optional[str] = Field(None, max_length=100)
    last_name: Optional[str] = Field(None, max_length=100)
    gender: Optional[str] = Field(None, max_length=20)
    date_of_birth: Optional[date] = None
    phone: Optional[str] = Field(None, max_length=30)
    email: Optional[str] = Field(None, max_length=100)
    address: Optional[str] = None
    department_id: Optional[int] = None
    department: Optional[str] = Field(None, max_length=100)
    designation_id: Optional[int] = None
    designation: Optional[str] = Field(None, max_length=100)
    salary: Optional[float] = Field(None, ge=0.0)
    join_date: Optional[date] = None
    status: Optional[str] = Field(None, max_length=20)

class WorkerResponse(WorkerBase):
    worker_id: int

    model_config = ConfigDict(from_attributes=True)
