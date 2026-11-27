from sqlalchemy import Column, Integer, String, Text, Float, Enum, ForeignKey, TIMESTAMP, JSON
from sqlalchemy.sql import func
from .database import Base

class User(Base):
    __tablename__ = "users"
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    role = Column(Enum('citizen', 'admin', 'analyst'), default='citizen')
    security_question = Column(String(255))
    security_answer_hash = Column(String(255))
    created_at = Column(TIMESTAMP, server_default=func.now())

class Complaint(Base):
    __tablename__ = "complaints"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    category = Column(String(100), nullable=False)
    description = Column(Text, nullable=False)
    location = Column(String(255))
    photo_url = Column(String(500))
    voice_note_url = Column(String(500))
    status = Column(Enum('Submitted', 'Under Review', 'In Progress', 'Resolved'), default='Submitted')
    created_at = Column(TIMESTAMP, server_default=func.now())
    updated_at = Column(TIMESTAMP, server_default=func.now(), onupdate=func.now())

class Dataset(Base):
    __tablename__ = "datasets"
    id = Column(Integer, primary_key=True, index=True)
    uploaded_by = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"))
    department = Column(String(100), default="General")
    filename = Column(String(255), nullable=False)
    filepath = Column(String(500), nullable=False)
    rows_count = Column(Integer, default=0)
    columns_count = Column(Integer, default=0)
    quality_score = Column(Float, default=0)
    uploaded_at = Column(TIMESTAMP, server_default=func.now())

class AnalyticsReport(Base):
    __tablename__ = "analytics_reports"
    id = Column(Integer, primary_key=True, index=True)
    dataset_id = Column(Integer, ForeignKey("datasets.id", ondelete="CASCADE"))
    insights_json = Column(JSON)
    charts_json = Column(JSON)
    created_at = Column(TIMESTAMP, server_default=func.now())

class ActivityLog(Base):
    __tablename__ = "activity_logs"
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=True)
    action = Column(String(100), nullable=False)
    details = Column(String(500))
    ip_address = Column(String(50))
    created_at = Column(TIMESTAMP, server_default=func.now())