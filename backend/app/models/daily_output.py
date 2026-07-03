import uuid
from sqlalchemy import Column, Integer, Date, Numeric, ForeignKey, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.database import Base

class DailyOutput(Base):
    __tablename__ = "daily_output"

    id = Column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid.uuid4,
        server_default=text("gen_random_uuid()"),
    )
    line_id = Column(
        Integer,
        ForeignKey("production_lines.id", ondelete="CASCADE"),
        nullable=False,
    )
    date = Column(Date, nullable=False)
    target_qty = Column(Integer, nullable=False)
    actual_qty = Column(Integer, nullable=False)
    defect_count = Column(Integer, nullable=False, default=0)
    efficiency_pct = Column(Numeric(5, 2), nullable=False)  # actual_qty / target_qty * 100
    worker_count = Column(Integer, nullable=False)
    incentive_earned = Column(Numeric(10, 2), nullable=False, default=0.00)

    # Relationships
    production_line = relationship("ProductionLine", back_populates="daily_outputs")
