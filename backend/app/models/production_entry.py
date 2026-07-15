import uuid
from sqlalchemy import Column, Integer, Date, DateTime, ForeignKey, text, Float
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class ProductionEntry(Base):
    __tablename__ = "production_entries"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    production_order_id = Column(UUID(as_uuid=True), ForeignKey("production_orders.id", ondelete="CASCADE"), nullable=False)
    production_line_id = Column(Integer, ForeignKey("production_lines.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    target = Column(Integer, nullable=False)
    completed = Column(Integer, default=0, nullable=False)
    reworked = Column(Integer, default=0, nullable=False)
    rejected = Column(Integer, default=0, nullable=False)
    efficiency = Column(Float, default=0.0, nullable=False)
    remarks = Column(text().type, nullable=True)

    # Relationships
    production_order = relationship("ProductionOrder", back_populates="entries")
    production_line = relationship("ProductionLine")
