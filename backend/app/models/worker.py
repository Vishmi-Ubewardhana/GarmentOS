from sqlalchemy import Column, String, Integer, Float, Date, Text, DateTime, text, ForeignKey
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Worker(Base):
    __tablename__ = "workers"

    worker_id = Column(Integer, primary_key=True, autoincrement=True)
    employee_no = Column(String(50), unique=True, nullable=False)
    first_name = Column(String(100), nullable=False)
    last_name = Column(String(100), nullable=False)
    gender = Column(String(20), nullable=False)  # Male/Female/Other
    date_of_birth = Column(Date, nullable=False)
    phone = Column(String(30), nullable=False)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=False)
    department_id = Column(Integer, ForeignKey("departments.department_id", ondelete="SET NULL"), nullable=True)
    department = Column(String(100), nullable=False)  # Legacy string field (kept for compatibility)
    designation_id = Column(Integer, ForeignKey("designations.designation_id", ondelete="RESTRICT"), nullable=True)
    designation = Column(String(100), nullable=False)  # Legacy string field (kept for compatibility)
    salary = Column(Float, nullable=False)
    join_date = Column(Date, nullable=False)
    status = Column(String(20), nullable=False)  # Active/Inactive
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    department_rel = relationship("Department", back_populates="workers")
    designation_rel = relationship("Designation", back_populates="workers")
    attendance_records = relationship(
        "Attendance",
        back_populates="worker",
        cascade="all, delete-orphan"
    )
    payroll_records = relationship(
        "Payroll",
        back_populates="worker",
        cascade="all, delete-orphan"
    )
    leaves = relationship(
        "Leave",
        back_populates="worker",
        cascade="all, delete-orphan"
    )
    user_account = relationship(
        "User",
        back_populates="worker",
        uselist=False
    )
