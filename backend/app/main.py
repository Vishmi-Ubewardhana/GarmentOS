from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base
from app.routers.worker import router as worker_router

# Automatically create database tables (if they don't exist)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="GarmentOS API",
    version="1.0.0"
)

# CORS configuration
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register routers
app.include_router(worker_router, prefix="/workers", tags=["Workers"])

@app.get("/")
def home():
    return {
        "message": "GarmentOS Backend Running!",
        "docs": "/docs"
    }