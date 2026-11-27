from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from .database import Base, engine
from . import models
from .routers import auth_router, complaint_router, dataset_router, admin_router,department_router
Base.metadata.create_all(bind=engine)

app = FastAPI(title="Civic Dashboard API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://localhost:5174",
        "http://localhost:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

os.makedirs("app/uploads/complaints", exist_ok=True)
os.makedirs("app/uploads/datasets", exist_ok=True)
app.mount("/uploads", StaticFiles(directory="app/uploads"), name="uploads")

app.include_router(auth_router.router)
app.include_router(complaint_router.router)
app.include_router(dataset_router.router)  # 👈 new
app.include_router(admin_router.router)
app.include_router(department_router.router)

@app.get("/")
def root():
    return {"message": "Civic Dashboard API is running 🚀"}

@app.get("/health")
def health():
    return {"status": "healthy"}