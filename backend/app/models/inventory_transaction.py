from sqlalchemy import Column, String, Integer, Text, DateTime, func, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class InventoryTransaction(Base):
    __tablename__ = "inventory_transactions"

    id = Column(Integer, primary_key=True, autoincrement=True)
    inventory_id = Column(Integer, ForeignKey("inventory_items.id", ondelete="CASCADE"), nullable=False)
    transaction_type = Column(String(20), nullable=False)  # IN, OUT, ADJUSTMENT, RETURN
    quantity = Column(Integer, nullable=False)
    reference_type = Column(String(50), nullable=True)     # e.g., Purchase Order, Production Line
    reference_id = Column(String(50), nullable=True)
    remarks = Column(Text, nullable=True)
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    item = relationship("InventoryItem", back_populates="transactions")
    creator = relationship("User")
