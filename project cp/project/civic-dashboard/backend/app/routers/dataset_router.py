from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
import pandas as pd
import os, uuid, shutil

from ..database import get_db
from ..models import Dataset, User
from ..auth import get_current_user
from ..services.quality import analyze_quality, clean_dataframe
from ..services.analytics_service import (
    generate_summary_stats,
    generate_chart_data,
    generate_insights,
)
from ..services.logger import log_activity

router = APIRouter(prefix="/datasets", tags=["Datasets"])

UPLOAD_DIR = "app/uploads/datasets"
os.makedirs(UPLOAD_DIR, exist_ok=True)


def load_dataframe(filepath: str) -> pd.DataFrame:
    ext = filepath.lower().split(".")[-1]
    if ext == "csv":
        return pd.read_csv(filepath)
    elif ext in ("xlsx", "xls"):
        return pd.read_excel(filepath)
    else:
        raise ValueError(f"Unsupported file type: {ext}")


@router.post("/upload")
async def upload_dataset(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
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

    dataset = Dataset(
        uploaded_by=user.id,
        filename=file.filename,
        filepath=filepath,
        rows_count=len(df_clean),
        columns_count=len(df_clean.columns),
        quality_score=quality["quality_score"],
    )
    db.add(dataset)
    db.commit()
    db.refresh(dataset)

    # Log the upload
    log_activity(
        db,
        user_id=user.id,
        action="dataset_uploaded",
        details=f"Uploaded '{file.filename}' ({len(df_clean)} rows, score {quality['quality_score']}%)",
    )

    preview = df_clean.head(10).fillna("").astype(str).to_dict(orient="records")
    columns = list(df_clean.columns)

    return {
        "dataset_id": dataset.id,
        "filename": file.filename,
        "quality": quality,
        "cleaning_actions": actions,
        "columns": columns,
        "preview": preview,
    }


@router.get("/{dataset_id}/analytics")
def dataset_analytics(
    dataset_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    dataset = db.query(Dataset).filter(Dataset.id == dataset_id).first()
    if not dataset:
        raise HTTPException(404, "Dataset not found")
    if not os.path.exists(dataset.filepath):
        raise HTTPException(404, "Dataset file missing on server")

    df = load_dataframe(dataset.filepath)
    df_clean, _ = clean_dataframe(df)

    return {
        "dataset_id": dataset.id,
        "filename": dataset.filename,
        "rows": len(df_clean),
        "columns": list(df_clean.columns),
        "summary_stats": generate_summary_stats(df_clean),
        "insights": generate_insights(df_clean),
        "charts": generate_chart_data(df_clean),
    }