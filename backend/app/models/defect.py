import uuid
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class Defect(Base):
    __tablename__ = "defects"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    production_order_id = Column(UUID(as_uuid=True), ForeignKey("production_orders.id", ondelete="CASCADE"), nullable=False)
    worker_id = Column(Integer, ForeignKey("workers.worker_id", ondelete="CASCADE"), nullable=False)
    machine_id = Column(UUID(as_uuid=True), ForeignKey("machines.id", ondelete="CASCADE"), nullable=False)
    line_id = Column(Integer, ForeignKey("production_lines.id", ondelete="CASCADE"), nullable=False)
    defect_type = Column(String(100), nullable=False)  # Wrong Stitch, Broken Stitch, Oil Mark, etc.
    quantity = Column(Integer, nullable=False)
    severity = Column(String(30), default="Medium", nullable=False)  # Low, Medium, High, Critical
    status = Column(String(30), default="Open", nullable=False)  # Open, Under Investigation, Reworked, Rejected, Closed
    root_cause = Column(String(200), nullable=True)  # Machine Issue, Worker Error, Material Issue, Needle Damage, Poor Training
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=text("now()"), nullable=False)

    # Relationships
    production_order = relationship("ProductionOrder")
    worker = relationship("Worker")
    machine = relationship("Machine")
    production_line = relationship("ProductionLine")
