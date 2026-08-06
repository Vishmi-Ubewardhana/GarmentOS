from sqlalchemy import create_engine
from sqlalchemy.orm import MetaData
from sqlalchemy.orm import declarative_base
from sqlalchemy.orm import sessionmaker
from dotenv import load_dotenv
import os

SCHEMA_NAME = "garment_schema"
metadata = MetaData(schema=SCHEMA_NAME)
Base = declarative_base(metadata=metadata)

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")

engine = create_engine(DATABASE_URL)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()