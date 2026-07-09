import uuid
from sqlalchemy import Column, Date, Time, Numeric, String, Text, ForeignKey, Integer, text, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Attendance(Base):
    __tablename__ = "attendance"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    worker_id = Column(
        Integer,
        ForeignKey("workers.worker_id", ondelete="CASCADE"),
        nullable=False,
    )
    date = Column(Date, nullable=False)
    check_in = Column(Time, nullable=True)
    check_out = Column(Time, nullable=True)
    status = Column(String(20), nullable=False)  # present / absent / late / half-day / leave
    overtime_hours = Column(Numeric(4, 2), nullable=True, default=0.00)
    note = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    worker = relationship("Worker", back_populates="attendance_records")
