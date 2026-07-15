from pydantic import BaseModel, Field
from uuid import UUID
from datetime import date, datetime
from typing import List, Optional

# --- Product Schemas ---
class ProductBase(BaseModel):
    product_code: str
    product_name: str
    product_type: Optional[str] = None
    is_active: bool = True

class ProductCreate(ProductBase):
    pass

class ProductResponse(ProductBase):
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

# --- Machine Schemas ---
class MachineBase(BaseModel):
    machine_code: str
    machine_name: str
    brand: Optional[str] = None
    category: str = "Sewing"
    purchase_date: Optional[date] = None
    warranty_expiry: Optional[date] = None
    status: str = "Active"
    line_id: Optional[int] = None
    department_id: Optional[int] = None

class MachineCreate(MachineBase):
    pass

class MachineResponse(MachineBase):
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

class MachineMaintenanceBase(BaseModel):
    maintenance_date: date
    technician: str
    cost: float = 0.0
    description: Optional[str] = None
    next_maintenance: Optional[date] = None

class MachineMaintenanceCreate(MachineMaintenanceBase):
    pass

class MachineMaintenanceResponse(MachineMaintenanceBase):
    id: UUID
    machine_id: UUID

    class Config:
        from_attributes = True

class MachineBreakdownBase(BaseModel):
    breakdown_date: date
    problem: str
    repair_cost: float = 0.0
    downtime: float = 0.0
    resolved_date: Optional[date] = None

class MachineBreakdownCreate(MachineBreakdownBase):
    pass

class MachineBreakdownResponse(MachineBreakdownBase):
    id: UUID
    machine_id: UUID

    class Config:
        from_attributes = True

# --- Line Schemas ---
class ProductionLineBase(BaseModel):
    line_name: str
    department_id: Optional[int] = None
    supervisor_id: Optional[int] = None
    capacity: int
    shift: Optional[str] = None
    status: str = "active"

class ProductionLineCreate(ProductionLineBase):
    pass

class ProductionLineResponse(ProductionLineBase):
    id: int
    worker_count: int = 0
    machine_count: int = 0
    live_efficiency: float = 0.0

    class Config:
        from_attributes = True

# --- ProductionOrder Schemas ---
class ProductionOrderBase(BaseModel):
    production_number: str
    customer_order_id: Optional[UUID] = None
    product_id: UUID
    quantity: int
    planned_start: date
    planned_end: date
    actual_start: Optional[date] = None
    actual_end: Optional[date] = None
    status: str = "Planning"
    priority: str = "Medium"
    remarks: Optional[str] = None

class ProductionOrderCreate(BaseModel):
    customer_order_id: Optional[UUID] = None
    product_id: UUID
    quantity: int
    planned_start: date
    planned_end: date
    priority: str = "Medium"
    remarks: Optional[str] = None

class ProductionOrderResponse(ProductionOrderBase):
    id: UUID
    created_at: datetime
    product: Optional[ProductResponse] = None

    class Config:
        from_attributes = True

# --- ProductionEntry Schemas ---
class ProductionEntryBase(BaseModel):
    production_order_id: UUID
    production_line_id: int
    date: date
    target: int
    completed: int
    reworked: int = 0
    rejected: int = 0
    efficiency: float = 0.0
    remarks: Optional[str] = None

class ProductionEntryCreate(BaseModel):
    production_order_id: UUID
    production_line_id: int
    date: date
    target: int
    completed: int
    reworked: int = 0
    rejected: int = 0
    remarks: Optional[str] = None

class ProductionEntryResponse(ProductionEntryBase):
    id: UUID

    class Config:
        from_attributes = True

# --- Defect Schemas ---
class DefectBase(BaseModel):
    production_order_id: UUID
    worker_id: int
    machine_id: UUID
    line_id: int
    defect_type: str
    quantity: int
    severity: str = "Medium"
    status: str = "Open"
    root_cause: Optional[str] = None
    remarks: Optional[str] = None

class DefectCreate(DefectBase):
    pass

class DefectResponse(DefectBase):
    id: UUID
    created_at: datetime

    class Config:
        from_attributes = True

# --- Dashboard & Report Schemas ---
class ProductionDashboard(BaseModel):
    today_target: int
    completed_qty: int
    remaining_qty: int
    efficiency: float
    delayed_orders_count: int

class MachineDashboard(BaseModel):
    running_machines: int
    idle_machines: int
    maintenance_machines: int
    breakdowns_this_month: int
    utilization_pct: float
    maintenance_cost: float
