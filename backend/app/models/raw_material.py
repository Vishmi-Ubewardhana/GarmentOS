import uuid
from sqlalchemy import Column, String, Numeric, DateTime, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class RawMaterial(Base):
    __tablename__ = "raw_materials"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    item_name = Column(String(200), nullable=False)
    category = Column(String(50), nullable=False)  # fabric / thread / accessory / trim / packing
    unit = Column(String(20), nullable=False)       # metres / kg / pcs / rolls
    current_qty = Column(Numeric(12, 3), nullable=False, default=0.000)
    reorder_level = Column(Numeric(12, 3), nullable=False, default=0.000)
    supplier_id = Column(
        UUID(as_uuid=True),
        ForeignKey("suppliers.id", ondelete="SET NULL"),
        nullable=True,
    )
    unit_cost = Column(Numeric(10, 2), nullable=False)
    last_updated = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    # Relationships
    supplier = relationship("Supplier")
