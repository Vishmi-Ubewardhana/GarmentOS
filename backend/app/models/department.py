from sqlalchemy import Column, String, Integer, Text, Boolean, DateTime, func
from sqlalchemy.orm import relationship
from app.database import Base

class Department(Base):
    __tablename__ = "departments"

    department_id = Column(Integer, primary_key=True, autoincrement=True)
    department_name = Column(String(100), unique=True, nullable=False, index=True)
    department_code = Column(String(50), unique=True, nullable=False, index=True)
    description = Column(Text, nullable=True)
    manager_name = Column(String(100), nullable=True)
    location = Column(String(100), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False)

    # Relationships
    workers = relationship("Worker", back_populates="department_rel")
    designations = relationship("Designation", back_populates="department", cascade="all, delete-orphan")

    @property
    def worker_count(self) -> int:
        return len(self.workers)
