import uuid
from sqlalchemy import Column, String, Float, DateTime, ForeignKey, Date, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class PurchaseOrder(Base):
    __tablename__ = "purchase_orders"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    po_number = Column(String(50), unique=True, index=True, nullable=False)
    supplier_id = Column(UUID(as_uuid=True), ForeignKey("suppliers.id", ondelete="RESTRICT"), nullable=False)
    order_date = Column(Date, nullable=False, server_default=func.current_date())
    expected_date = Column(Date, nullable=True)
    total_amount = Column(Float, default=0.0, nullable=False)
    
    # Status: Draft, Pending Approval, Approved, Ordered, Partially Received, Completed, Cancelled
    status = Column(String(30), default="Draft", nullable=False)
    
    # Payment Status: Unpaid, Partially Paid, Paid
    payment_status = Column(String(30), default="Unpaid", nullable=False)
    
    created_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_by = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    approved_date = Column(DateTime(timezone=True), nullable=True)
    remarks = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # Relationships
    supplier = relationship("Supplier", foreign_keys=[supplier_id])
    creator = relationship("User", foreign_keys=[created_by])
    approver = relationship("User", foreign_keys=[approved_by])
    items = relationship("PurchaseOrderItem", back_populates="purchase_order", cascade="all, delete-orphan")
    receipts = relationship("PurchaseReceipt", back_populates="purchase_order", cascade="all, delete-orphan")
    payments = relationship("PurchasePayment", back_populates="purchase_order", cascade="all, delete-orphan")
