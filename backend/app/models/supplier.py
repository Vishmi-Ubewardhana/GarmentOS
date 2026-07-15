import uuid
from sqlalchemy import Column, String, Text, DateTime, Float, Boolean, text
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
    supplier_code = Column(String(100), unique=True, index=True, nullable=False)
    company_name = Column(String(200), index=True, nullable=False)
    contact_person = Column(String(100), nullable=True)
    phone = Column(String(50), nullable=True)
    telephone = Column(String(50), nullable=True)
    email = Column(String(100), nullable=True)
    address = Column(Text, nullable=True)
    city = Column(String(100), nullable=True)
    country = Column(String(100), nullable=True)
    tax_number = Column(String(100), nullable=True)
    payment_terms = Column(String(100), nullable=True)
    currency = Column(String(20), nullable=True)
    rating = Column(Float, default=0.0, nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)
    
    # Rating sub-criteria
    rating_quality = Column(Float, default=0.0, nullable=True)
    rating_speed = Column(Float, default=0.0, nullable=True)
    rating_communication = Column(Float, default=0.0, nullable=True)
    rating_pricing = Column(Float, default=0.0, nullable=True)
    rating_packaging = Column(Float, default=0.0, nullable=True)

    # Legacy fields (kept for compatibility with any old views/codes)
    name = Column(String(200), nullable=True)
    contact_info = Column(Text, nullable=True)
    
    created_at = Column(DateTime(timezone=True), server_default=func.now())
