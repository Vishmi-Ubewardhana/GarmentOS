import uuid
from sqlalchemy import Column, String, DateTime, text
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base

class Machine(Base):
    __tablename__ = "machines"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    machine_code = Column(String(50), unique=True, index=True, nullable=False)
    machine_name = Column(String(100), nullable=False)
    machine_type = Column(String(100), nullable=True)  # e.g., Lockstitch, Overlock, Buttonhole
    status = Column(String(50), default="Active", nullable=False)  # Active, Maintenance, Breakdown
    created_at = Column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
