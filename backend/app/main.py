from fastapi import FastAPI

from app.database import engine, Base

from app.models import User

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="GarmentOS API",
    version="1.0.0"
)


@app.get("/")
def home():
    return {
        "message": "GarmentOS Backend Running!"
    }