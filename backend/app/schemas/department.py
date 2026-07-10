from datetime import datetime
from pydantic import BaseModel, Field, ConfigDict
from typing import Optional, List

class DepartmentBase(BaseModel):
    department_name: str = Field(..., max_length=100)
    department_code: str = Field(..., max_length=50)
    description: Optional[str] = None
    manager_name: Optional[str] = Field(None, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    is_active: bool = True

class DepartmentCreate(DepartmentBase):
    pass

class DepartmentUpdate(BaseModel):
    department_name: Optional[str] = Field(None, max_length=100)
    department_code: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = None
    manager_name: Optional[str] = Field(None, max_length=100)
    location: Optional[str] = Field(None, max_length=100)
    is_active: Optional[bool] = None

# Mini Worker schema for listing workers under a department
class WorkerMini(BaseModel):
    worker_id: int
    employee_no: str
    first_name: str
    last_name: str
    designation: str
    status: str

    model_config = ConfigDict(from_attributes=True)

class DepartmentResponse(DepartmentBase):
    department_id: int
    worker_count: int = 0
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)

class DepartmentDetailResponse(DepartmentResponse):
    workers: List[WorkerMini] = []

    model_config = ConfigDict(from_attributes=True)
