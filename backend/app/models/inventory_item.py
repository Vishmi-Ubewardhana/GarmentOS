from sqlalchemy import Column, String, Integer, Float, Boolean, DateTime, func, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class InventoryItem(Base):
    __tablename__ = "inventory_items"

    id = Column(Integer, primary_key=True, autoincrement=True)
    item_code = Column(String(50), unique=True, index=True, nullable=False)
    item_name = Column(String(200), index=True, nullable=False)
    category_id = Column(String(50), nullable=False)  # Category name/code
    unit = Column(String(20), nullable=False)          # meters, pieces, kg, etc.
    minimum_stock = Column(Integer, default=0, nullable=False)
    current_stock = Column(Integer, default=0, nullable=False)
    cost_price = Column(Float, nullable=False)
    warehouse_id = Column(String(100), nullable=True)  # e.g., Warehouse A, Floor 2
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("suppliers.id", ondelete="SET NULL"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    # Relationships
    supplier = relationship("Supplier")
    transactions = relationship("InventoryTransaction", back_populates="item", cascade="all, delete-orphan")
