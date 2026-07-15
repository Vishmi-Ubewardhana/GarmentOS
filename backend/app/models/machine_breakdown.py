import uuid
from sqlalchemy import Column, Date, Float, String, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class MachineBreakdown(Base):
    __tablename__ = "machine_breakdowns"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    machine_id = Column(UUID(as_uuid=True), ForeignKey("machines.id", ondelete="CASCADE"), nullable=False)
    breakdown_date = Column(Date, nullable=False)
    problem = Column(String(200), nullable=False)
    repair_cost = Column(Float, default=0.0, nullable=False)
    downtime = Column(Float, default=0.0, nullable=False)  # in Hours
    resolved_date = Column(Date, nullable=True)

    # Relationships
    machine = relationship("Machine")
