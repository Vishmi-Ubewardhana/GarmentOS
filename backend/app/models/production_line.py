from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class ProductionLine(Base):
    __tablename__ = "production_lines"

    id = Column(Integer, primary_key=True)
    line_name = Column(String(50), nullable=False)
    department_id = Column(
        Integer,
        ForeignKey("departments.department_id", ondelete="RESTRICT"),
        nullable=True,
    )
    supervisor_id = Column(
        Integer,
        ForeignKey("workers.worker_id", ondelete="SET NULL"),
        nullable=True,
    )
    capacity = Column(Integer, nullable=False)  # Target output units per day
    shift = Column(String(50), nullable=True)  # Morning, Afternoon, Evening, Night
    current_order_id = Column(
        UUID(as_uuid=True),
        ForeignKey("orders.id", ondelete="SET NULL"),
        nullable=True,
    )
    status = Column(String(20), nullable=False)  # active / idle / maintenance

    # Relationships
    supervisor = relationship("Worker", foreign_keys=[supervisor_id])
    department_rel = relationship("Department")
    current_order = relationship("Order", foreign_keys=[current_order_id])
    daily_outputs = relationship(
        "DailyOutput",
        back_populates="production_line",
        cascade="all, delete-orphan"
    )
    line_workers = relationship("LineWorker", back_populates="production_line", cascade="all, delete-orphan")
    line_machines = relationship("LineMachine", back_populates="production_line", cascade="all, delete-orphan")

