import uuid
from sqlalchemy import Column, Integer, Date, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class LineWorker(Base):
    __tablename__ = "line_workers"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    line_id = Column(Integer, ForeignKey("production_lines.id", ondelete="CASCADE"), nullable=False)
    worker_id = Column(Integer, ForeignKey("workers.worker_id", ondelete="CASCADE"), nullable=False)
    assigned_date = Column(Date, nullable=False, server_default=text("CURRENT_DATE"))

    # Relationships
    worker = relationship("Worker")
    production_line = relationship("ProductionLine", back_populates="line_workers")
