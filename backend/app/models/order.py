import uuid
from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Order(Base):
    __tablename__ = "orders"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    buyer_name = Column(String(200), nullable=False)
    style_code = Column(String(50), nullable=False)
    product_type = Column(String(100), nullable=False)
    total_qty = Column(Integer, nullable=False)
    produced_qty = Column(Integer, nullable=False, default=0)
    deadline = Column(Date, nullable=False)
    status = Column(String(20), nullable=False)  # pending / in-progress / completed / delayed / shipped
    line_id = Column(
        Integer,
        ForeignKey("production_lines.id", ondelete="SET NULL"),
        nullable=True,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    assigned_line = relationship("ProductionLine", foreign_keys=[line_id])
