from sqlalchemy import Column, String, Integer, Text, Boolean, DateTime, func, ForeignKey, Numeric
from sqlalchemy.orm import relationship
from app.database import Base

class Designation(Base):
    __tablename__ = "designations"

    designation_id = Column(Integer, primary_key=True, autoincrement=True)
    designation_name = Column(String(100), unique=True, nullable=False, index=True)
    designation_code = Column(String(50), unique=True, nullable=False, index=True)
    department_id = Column(Integer, ForeignKey("departments.department_id", ondelete="RESTRICT"), nullable=False)
    basic_salary = Column(Numeric(10, 2), nullable=False, default=0.00)
    overtime_rate = Column(Numeric(6, 2), nullable=False, default=0.00)
    description = Column(Text, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    department = relationship("Department", back_populates="designations")
    workers = relationship("Worker", back_populates="designation_rel")

    @property
    def worker_count(self) -> int:
        return len(self.workers)
