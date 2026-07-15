import uuid
from sqlalchemy import Column, Date, Float, String, ForeignKey, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class MachineMaintenance(Base):
    __tablename__ = "machine_maintenance"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    machine_id = Column(UUID(as_uuid=True), ForeignKey("machines.id", ondelete="CASCADE"), nullable=False)
    maintenance_date = Column(Date, nullable=False)
    technician = Column(String(100), nullable=False)
    cost = Column(Float, default=0.0, nullable=False)
    description = Column(Text, nullable=True)
    next_maintenance = Column(Date, nullable=True)

    # Relationships
    machine = relationship("Machine")
