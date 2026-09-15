from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import engine, Base, SessionLocal

from app.routers.worker import router as worker_router
from app.routers.auth import router as auth_router
from app.routers.attendance import router as attendance_router
from app.routers.department import router as department_router
from app.routers.designation import router as designation_router
from app.routers.leave import router as leave_router
from app.routers.payroll import router as payroll_router

from app.routers.inventory import router as inventory_router

from app.routers.supplier import router as supplier_router
from app.routers.purchase import router as purchase_router

from app.routers.production import router as production_router
from app.routers.production_line import router as production_line_router
from app.routers.defect import router as defect_router
from app.routers.machine import router as machine_router

from app.routers.dashboard import router as dashboard_router
from app.routers.reports import router as reports_router

from app.routers.ml import router as ml_router
from app.routers.prediction import router as prediction_router
from app.routers.analytics import router as analytics_router
from app.routers.websocket import router as websocket_router
from app.routers.agent import router as agent_router

from app.crud.user import seed_demo_users
from app.services.vector_store import index_knowledge_base



# ============================================================
# DATABASE TABLES
# ============================================================

Base.metadata.create_all(bind=engine)


# ============================================================
# FASTAPI
# ============================================================

app = FastAPI(
    title="GarmentOS API",
    version="1.0.0"
)


# ============================================================
# CORS
# ============================================================

origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "http://localhost:5174",
    "http://127.0.0.1:5174",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,

    allow_origins=origins,

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)


# ============================================================
# ROUTERS
# ============================================================

app.include_router(
    auth_router,
    prefix="/auth",
    tags=["Authentication"]
)

app.include_router(
    worker_router,
    prefix="/workers",
    tags=["Workers"]
)

app.include_router(
    attendance_router,
    prefix="/attendance",
    tags=["Attendance"]
)

app.include_router(
    department_router,
    prefix="/departments",
    tags=["Departments"]
)

app.include_router(
    designation_router,
    prefix="/designations",
    tags=["Designations"]
)

app.include_router(
    leave_router,
    prefix="/leaves",
    tags=["Leaves"]
)

app.include_router(
    payroll_router,
    prefix="/payroll",
    tags=["Payroll"]
)


app.include_router(
    inventory_router,
    prefix="/inventory",
    tags=["Inventory"]
)

app.include_router(
    supplier_router,
    prefix="/suppliers",
    tags=["Suppliers"]
)

app.include_router(
    purchase_router,
    prefix="",
    tags=["Purchase"]
)

app.include_router(
    production_router,
    prefix="/production",
    tags=["Production"]
)

app.include_router(
    production_line_router,
    prefix="/production-lines",
    tags=["Production Lines"]
)

app.include_router(
    defect_router,
    prefix="/defects",
    tags=["Defect Tracking"]
)

app.include_router(
    machine_router,
    prefix="/machines",
    tags=["Machine Management"]
)

app.include_router(
    dashboard_router,
    prefix="/dashboard",
    tags=["ERP Dashboards"]
)

app.include_router(
    reports_router,
    prefix="/reports",
    tags=["CSV Reports"]
)


# ============================================================
# MACHINE LEARNING
# ============================================================

app.include_router(
    ml_router,
    prefix="/ml",
    tags=["Machine Learning"]
)


# ============================================================
# PREDICTION HISTORY
# ============================================================

app.include_router(
    prediction_router,
    prefix="/predictions",
    tags=["Predictions"]
)

app.include_router(
    analytics_router,
    prefix="/analytics",
    tags=["Analytics"]
)

app.include_router(
    websocket_router,
    prefix="/ws",
    tags=["WebSocket Live Feed"]
)

# AI Operations Agent
app.include_router(
    agent_router,
    prefix="/agent",
    tags=["AI Operations Agent"]
)



# ============================================================
# STARTUP
# ============================================================

@app.on_event("startup")
def startup_event():

    db = SessionLocal()

    try:
        seed_demo_users(db)
        # Index HR SOPs into ChromaDB
        try:
            index_knowledge_base()
        except Exception as kb_err:
            print(f"ChromaDB knowledge base startup indexing: {kb_err}")
    finally:
        db.close()


# ============================================================
# HOME
# ============================================================

@app.get("/")
def home():

    return {
        "message": "GarmentOS Backend Running!",
        "docs": "/docs"
    }