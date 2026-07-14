import uuid
from sqlalchemy import Column, String, Text, DateTime, Float, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.sql import func
from app.database import Base

class Supplier(Base):
    __tablename__ = "suppliers"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    # Legacy fields (kept for compatibility)
    name = Column(String(200), nullable=True)
    contact_info = Column(Text, nullable=True)
    
    # New Supplier fields
    supplier_code = Column(String(50), unique=True, index=True, nullable=True)
    company_name = Column(String(200), index=True, nullable=True)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    country = Column(String(100), nullable=True)
    tax_number = Column(String(50), nullable=True)
    payment_terms = Column(String(50), nullable=True)
    status = Column(String(20), default="Active", nullable=True)  # Active / Inactive
    
    # Manager ratings (1.0 to 5.0)
    rating_quality = Column(Float, nullable=True)
    rating_price = Column(Float, nullable=True)
    rating_delivery = Column(Float, nullable=True)
    rating_communication = Column(Float, nullable=True)
    average_score = Column(Float, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
