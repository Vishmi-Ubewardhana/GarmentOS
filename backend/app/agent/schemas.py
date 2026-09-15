from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


# 1. KPI Dashboard
class KpiDashboardInput(BaseModel):
    pass


# MVP production and prediction tools
class TodayProductionInput(BaseModel):
    team: Optional[int] = Field(default=None, description="Optional production line ID to filter by.")


class PredictionHistoryInput(BaseModel):
    team: Optional[str] = Field(default=None, description="Optional team or line identifier to filter by.")
    limit: int = Field(default=10, ge=1, le=100, description="Maximum number of recent predictions to return.")


# 2. Line Efficiency
class LineEfficiencyInput(BaseModel):
    from_date: Optional[str] = Field(
        default=None,
        description="Start date for efficiency query (YYYY-MM-DD), e.g. Monday's date."
    )
    to_date: Optional[str] = Field(
        default=None,
        description="End date for efficiency query (YYYY-MM-DD), e.g. today's date."
    )


# 3. Low Stock Items
class LowStockItemsInput(BaseModel):
    category: Optional[str] = Field(
        default="fabric",
        description="Item category filter, e.g. 'fabric', 'thread', 'trim', 'button', or 'all'."
    )


# 4. Today Attendance
class TodayAttendanceInput(BaseModel):
    department: Optional[str] = Field(
        default="sewing",
        description="Department name to filter attendance, e.g. 'sewing', 'cutting', 'finishing', 'all'."
    )


# 5. Estimate Order Completion
class EstimateOrderCompletionInput(BaseModel):
    order_qty: int = Field(
        ...,
        description="Total quantity of garment pieces to produce, e.g. 15000."
    )
    product_type: str = Field(
        ...,
        description="Type of apparel product, e.g. 't-shirt', 'polo', 'jacket', 'trousers', 'shirt', 'dress'."
    )
    lines: Optional[Any] = Field(
        default=1,
        description="Number of assigned lines (int) or list of line IDs, e.g. 2 or [1, 2]."
    )
    efficiency: Optional[float] = Field(
        default=0.80,
        description="Expected average line efficiency as decimal, e.g. 0.80 for 80%."
    )
    target_date: Optional[str] = Field(
        default=None,
        description="Target completion deadline date (YYYY-MM-DD or readable like 'Sept 20') to check against."
    )


# 6. Predict Defect Risk
class PredictDefectRiskInput(BaseModel):
    line_no: int = Field(
        ...,
        description="Production line number to evaluate quality and defect risk for, e.g. 2."
    )


# 7. Search HR Policy
class SearchHrPolicyInput(BaseModel):
    query: str = Field(
        ...,
        description="Search inquiry for HR manual, SOPs, leaves, safety, overtime, or code of conduct, e.g. 'leave approval process'."
    )


# 8. Worker Risk List
class WorkerRiskListInput(BaseModel):
    threshold: Optional[float] = Field(
        default=0.70,
        description="Probability threshold for flagging worker absenteeism risk, e.g. 0.70."
    )


# 9. Payroll Summary
class PayrollSummaryInput(BaseModel):
    month: Optional[str] = Field(
        default=None,
        description="Payroll month in YYYY-MM format, e.g. '2024-06'. Defaults to current or latest available month."
    )


# 10. Predict Line Productivity (XGBoost)
class PredictLineProductivityInput(BaseModel):
    team: int = Field(default=1, description="Production line / team number (1 to 12).")
    department: str = Field(default="sweing", description="Department name, e.g. 'sweing' or 'finishing'.")
    targeted_productivity: float = Field(default=0.80, description="Target productivity ratio (0.0 to 1.0).")
    smv: float = Field(default=26.16, description="Standard Minute Value of the garment style.")
    wip: float = Field(default=1108.0, description="Work In Progress units on the line.")
    over_time: int = Field(default=7080, description="Total line overtime in minutes.")
    incentive: int = Field(default=50, description="Financial incentive amount in LKR.")
    idle_time: float = Field(default=0.0, description="Reported machine/line idle duration in minutes.")
    idle_men: int = Field(default=0, description="Number of idle workers.")
    no_of_style_change: int = Field(default=0, description="Number of style changeovers.")
    no_of_workers: float = Field(default=59.0, description="Total number of operators assigned to the line.")


# 11. Machine Status
class MachineStatusInput(BaseModel):
    line_no: Optional[int] = Field(
        default=None,
        description="Optional production line number to filter machines for."
    )
    status: Optional[str] = Field(
        default=None,
        description="Optional status filter: 'Active', 'Maintenance', 'Breakdown'."
    )


# 12. Order Status
class OrderStatusInput(BaseModel):
    buyer_name: Optional[str] = Field(
        default=None,
        description="Optional buyer name to filter orders by, e.g. 'ZARA', 'H&M', 'Nike'."
    )
    style_code: Optional[str] = Field(
        default=None,
        description="Optional garment style code, e.g. 'STY-8802'."
    )
    status: Optional[str] = Field(
        default=None,
        description="Optional status filter: 'pending', 'in-progress', 'completed', 'delayed'."
    )


# Agent Request/Response Schemas
class AgentChatRequest(BaseModel):
    message: str = Field(..., description="User prompt or manager query")
    conversation_id: Optional[str] = Field(default=None, description="Optional conversation session ID")


class ToolExecutionDetail(BaseModel):
    tool_name: str
    arguments: Dict[str, Any]
    result: Dict[str, Any]


class AgentChatResponse(BaseModel):
    reply: str
    tools_called: List[str] = []
    tool_details: List[ToolExecutionDetail] = []
    conversation_id: Optional[str] = None
