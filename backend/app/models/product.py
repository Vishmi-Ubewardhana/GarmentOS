import uuid
from sqlalchemy import Column, String, Boolean, DateTime, text
from sqlalchemy.dialects.postgresql import UUID
from app.database import Base

class Product(Base):
    __tablename__ = "products"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    product_code = Column(String(50), unique=True, index=True, nullable=False)
    product_name = Column(String(200), index=True, nullable=False)
    product_type = Column(String(100), nullable=True)  # e.g., T-Shirt, Blouse, Jacket
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=text("now()"), nullable=False)
