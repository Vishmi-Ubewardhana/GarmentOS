import uuid
from sqlalchemy import Column, String, Integer, Date, DateTime, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class ProductionOrder(Base):
    __tablename__ = "production_orders"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    production_number = Column(String(50), unique=True, index=True, nullable=False)
    customer_order_id = Column(UUID(as_uuid=True), ForeignKey("orders.id", ondelete="SET NULL"), nullable=True)
    product_id = Column(UUID(as_uuid=True), ForeignKey("products.id", ondelete="RESTRICT"), nullable=False)
    quantity = Column(Integer, nullable=False)
    planned_start = Column(Date, nullable=False)
    planned_end = Column(Date, nullable=False)
    actual_start = Column(Date, nullable=True)
    actual_end = Column(Date, nullable=True)
    status = Column(String(30), default="Planning", nullable=False)  # Planning, Material Ready, In Progress, Paused, Completed, Cancelled
    priority = Column(String(20), default="Medium", nullable=False)  # Low, Medium, High, Critical
    remarks = Column(text().type, nullable=True)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=text("now()"), nullable=False)

    # Relationships
    customer_order = relationship("Order")
    product = relationship("Product")
    creator = relationship("User")
    entries = relationship("ProductionEntry", back_populates="production_order", cascade="all, delete-orphan")
