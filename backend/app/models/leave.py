from sqlalchemy import Column, String, Integer, Date, Text, DateTime, func, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class Leave(Base):
    __tablename__ = "leaves"

    leave_id = Column(Integer, primary_key=True, autoincrement=True)
    worker_id = Column(Integer, ForeignKey("workers.worker_id", ondelete="CASCADE"), nullable=False)
    leave_type = Column(String(50), nullable=False)  # Annual Leave, Medical Leave, etc.
    start_date = Column(Date, nullable=False)
    end_date = Column(Date, nullable=False)
    total_days = Column(Integer, nullable=False)
    reason = Column(Text, nullable=True)
    attachment = Column(String(255), nullable=True)
    status = Column(String(30), default="pending", nullable=False)  # pending, approved, rejected, cancelled
    approved_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    applied_date = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    approved_date = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    worker = relationship("Worker", back_populates="leaves")
    approver = relationship("User", foreign_keys=[approved_by])
