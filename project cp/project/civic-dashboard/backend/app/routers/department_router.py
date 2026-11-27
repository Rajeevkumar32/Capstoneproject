from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import func
import pandas as pd
import os, uuid, shutil

from ..database import get_db
from ..models import Dataset, User
from ..auth import get_current_user, require_role
from ..services.quality import analyze_quality, clean_dataframe
from ..services.analytics_service import (
    generate_summary_stats,
    generate_chart_data,
    generate_insights,
    _sanitize,
)
from ..services.logger import log_activity

router = APIRouter(prefix="/departments", tags=["Departments"])

UPLOAD_DIR = "app/uploads/datasets"
os.makedirs(UPLOAD_DIR, exist_ok=True)

DEPARTMENTS = [
    "Education",
    "Health",
    "Transport",
    "Roads",
    "Water",
    "Electricity",
    "Environment",
    "General",
]


def load_dataframe(filepath: str) -> pd.DataFrame:
    ext = filepath.lower().split(".")[-1]
    if ext == "csv":
        return pd.read_csv(filepath)
    elif ext in ("xlsx", "xls"):
        return pd.read_excel(filepath)
    raise ValueError(f"Unsupported file type: {ext}")


@router.get("/list")
def list_departments(
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Return each department with dataset count."""
    counts = (
        db.query(Dataset.department, func.count(Dataset.id))
        .group_by(Dataset.department)
        .all()
    )
    count_map = {dept: cnt for dept, cnt in counts if dept}

    return {
        "departments": [
            {"name": dept, "dataset_count": count_map.get(dept, 0)}
            for dept in DEPARTMENTS
        ]
    }


@router.post("/upload")
async def upload_department_dataset(
    department: str = Form(...),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    if department not in DEPARTMENTS:
        raise HTTPException(400, f"Unknown department: {department}")

    ext = file.filename.split(".")[-1].lower()
    if ext not in ("csv", "xlsx", "xls"):
        raise HTTPException(400, "Only CSV and Excel files are supported")

    filename = f"{uuid.uuid4()}.{ext}"
    filepath = os.path.join(UPLOAD_DIR, filename)

    with open(filepath, "wb") as f:
        shutil.copyfileobj(file.file, f)

    try:
        df = load_dataframe(filepath)
    except Exception as e:
        os.remove(filepath)
        raise HTTPException(400, f"Could not read file: {str(e)}")

    quality = analyze_quality(df)
    df_clean, actions = clean_dataframe(df)

    # Safe quality score
    qs = quality.get("quality_score", 0)
    if qs is None or (isinstance(qs, float) and (qs != qs)):  # NaN check
        qs = 0.0

    dataset = Dataset(
        uploaded_by=user.id,
        department=department,
        filename=file.filename,
        filepath=filepath,
        rows_count=len(df_clean),
        columns_count=len(df_clean.columns),
        quality_score=float(qs),
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)

    log_activity(
        db,
        user_id=user.id,
        action="department_upload",
        details=f"[{department}] Uploaded '{file.filename}' ({len(df_clean)} rows)",
    )

    return _sanitize({
        "dataset_id": dataset.id,
        "department": department,
        "filename": file.filename,
        "quality": quality,
        "cleaning_actions": actions,
    })


@router.get("/{department}/datasets")
def department_datasets(
    department: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """List all datasets uploaded for a department."""
    rows = (
        db.query(Dataset)
        .filter(Dataset.department == department)
        .order_by(Dataset.uploaded_at.desc())
        .all()
    )
    return {
        "department": department,
        "datasets": [
            {
                "id": d.id,
                "filename": d.filename,
                "rows_count": d.rows_count,
                "columns_count": d.columns_count,
                "quality_score": d.quality_score,
                "uploaded_at": d.uploaded_at,
            }
            for d in rows
        ],
    }


@router.get("/{department}/analytics")
def department_analytics(
    department: str,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Combine all datasets of a department and return unified analytics."""
    datasets = db.query(Dataset).filter(Dataset.department == department).all()
    if not datasets:
        raise HTTPException(404, f"No datasets found for {department}")

    frames = []
    all_actions = []
    for d in datasets:
        if os.path.exists(d.filepath):
            try:
                df = load_dataframe(d.filepath)
                df_clean, actions = clean_dataframe(df)
                frames.append(df_clean)
                all_actions.extend(actions)
            except Exception:
                continue

    if not frames:
        raise HTTPException(400, "No readable data for this department")

    combined = pd.concat(frames, ignore_index=True)

    response = {
        "department": department,
        "total_datasets": len(datasets),
        "total_rows": len(combined),
        "columns": list(combined.columns),
        "cleaning_actions": all_actions,
        "summary_stats": generate_summary_stats(combined),
        "insights": generate_insights(combined),
        "charts": generate_chart_data(combined),
    }
    return _sanitize(response)


@router.delete("/datasets/{dataset_id}")
def delete_department_dataset(
    dataset_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Admin deletes a department dataset."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(404, "Dataset not found")

    if dataset.filepath and os.path.exists(dataset.filepath):
        try:
            os.remove(dataset.filepath)
        except Exception:
            pass

    log_activity(
        db,
        user_id=user.id,
        action="dataset_deleted",
        details=f"Deleted [{dataset.department}] '{dataset.filename}'",
    )

    db.delete(dataset)
    db.commit()
    return {"message": "Dataset deleted successfully"}


@router.get("/datasets/{dataset_id}/analytics")
def single_dataset_analytics(
    dataset_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Analytics for a single dataset — with preprocessing actions."""
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(404, "Dataset not found")
    if not os.path.exists(dataset.filepath):
        raise HTTPException(404, "Dataset file missing on server")

    # Load raw data
    df = load_dataframe(dataset.filepath)

    # Quality check BEFORE cleaning
    quality_before = analyze_quality(df)

    # Clean the data
    df_clean, actions = clean_dataframe(df)

    # Quality check AFTER cleaning
    quality_after = analyze_quality(df_clean)

    # Build response
    response = {
        "dataset_id": dataset.id,
        "filename": dataset.filename,
        "department": dataset.department,
        "rows": len(df_clean),
        "columns": list(df_clean.columns),
        "quality_before": quality_before,
        "quality_after": quality_after,
        "cleaning_actions": actions,
        "summary_stats": generate_summary_stats(df_clean),
        "insights": generate_insights(df_clean),
        "charts": generate_chart_data(df_clean),
        "preview": df_clean.head(20).fillna("").astype(str).to_dict(orient="records"),
    }

    # Sanitize EVERYTHING before returning
    return _sanitize(response)