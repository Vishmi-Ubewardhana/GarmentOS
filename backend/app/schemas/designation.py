from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List
from decimal import Decimal

# Mini Department schema for designation response
class DepartmentMini(BaseModel):
    department_id: int
    department_name: str
    department_code: str

    model_config = ConfigDict(from_attributes=True)

# Mini Worker schema for listing workers under designation
class WorkerMini(BaseModel):
    worker_id: int
    employee_no: str
    first_name: str
    last_name: str
    status: str

    model_config = ConfigDict(from_attributes=True)

class DesignationBase(BaseModel):
    designation_name: str = Field(..., max_length=100)
    designation_code: str = Field(..., max_length=50)
    department_id: int
    basic_salary: Decimal = Field(..., gt=0, decimal_places=2)
    overtime_rate: Decimal = Field(..., ge=0, decimal_places=2)
    description: Optional[str] = None
    is_active: bool = True

class DesignationCreate(DesignationBase):
    pass

class DesignationUpdate(BaseModel):
    designation_name: Optional[str] = Field(None, max_length=100)
    designation_code: Optional[str] = Field(None, max_length=50)
    department_id: Optional[int] = None
    basic_salary: Optional[Decimal] = Field(None, gt=0, decimal_places=2)
    overtime_rate: Optional[Decimal] = Field(None, ge=0, decimal_places=2)
    description: Optional[str] = None
    is_active: Optional[bool] = None

class DesignationResponse(DesignationBase):
    designation_id: int
    worker_count: int = 0
    created_at: datetime
    department: Optional[DepartmentMini] = None

    model_config = ConfigDict(from_attributes=True)

class DesignationDetailResponse(DesignationResponse):
    workers: List[WorkerMini] = []

    model_config = ConfigDict(from_attributes=True)
