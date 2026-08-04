from pydantic import BaseModel

class ProductivityRequest(BaseModel):
    quarter: str
    department: str
    day: str
    team: int
    targeted_productivity: float
    smv: float
    wip: float
    over_time: int
    incentive: int
    idle_time: float
    idle_men: int
    no_of_style_change: int
    no_of_workers: float

class ProductivityResponse(BaseModel):
    predicted_productivity: float