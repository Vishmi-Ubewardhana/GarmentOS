import uuid
from sqlalchemy import Column, String, Numeric, Date, ForeignKey, Integer, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class Payroll(Base):
    __tablename__ = "payroll"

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
    month = Column(String(7), nullable=False)  # YYYY-MM
    basic = Column(Numeric(10, 2), nullable=False)
    incentive = Column(Numeric(10, 2), nullable=False, default=0.00)
    overtime_pay = Column(Numeric(10, 2), nullable=False, default=0.00)
    epf_employee = Column(Numeric(10, 2), nullable=False)  # 8%
    epf_employer = Column(Numeric(10, 2), nullable=False)  # 12%
    etf = Column(Numeric(10, 2), nullable=False)  # 3%
    gross = Column(Numeric(10, 2), nullable=False)
    net = Column(Numeric(10, 2), nullable=False)
    status = Column(String(20), nullable=False)  # draft / approved / paid
    paid_date = Column(Date, nullable=True)

    # Relationships
    worker = relationship("Worker", back_populates="payroll_records")
