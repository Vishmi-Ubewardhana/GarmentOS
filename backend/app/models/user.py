import uuid
from sqlalchemy import Column, String, Boolean, DateTime, ForeignKey, Text, Integer, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    email = Column(String(200), unique=True, nullable=False)
    hashed_password = Column(Text, nullable=False)
    role = Column(String(30), nullable=False)  # manager / hr_officer / supervisor / store_keeper / worker
    worker_id = Column(
        Integer,
        ForeignKey("workers.worker_id", ondelete="SET NULL"),
        nullable=True,
    )
    is_active = Column(Boolean, default=True, nullable=False)
    last_login = Column(DateTime(timezone=True), nullable=True)

    # Relationships
    worker = relationship("Worker", back_populates="user_account")