from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from sqlalchemy.orm import Session
from typing import List, Optional
import shutil, os, uuid

from ..database import get_db
from ..models import Complaint, User
from ..schemas import ComplaintOut, ComplaintStatusUpdate
from ..auth import get_current_user, require_role
from ..services.logger import log_activity

router = APIRouter(prefix="/complaints", tags=["Complaints"])

UPLOAD_DIR = "app/uploads/complaints"
VOICE_DIR = "app/uploads/voice_notes"
os.makedirs(UPLOAD_DIR, exist_ok=True)
os.makedirs(VOICE_DIR, exist_ok=True)


@router.post("/", response_model=ComplaintOut)
def create_complaint(
    category: str = Form(...),
    description: str = Form(...),
    location: Optional[str] = Form(None),
    photo: Optional[UploadFile] = File(None),
    voice_note: Optional[UploadFile] = File(None),
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    photo_url = None
    if photo:
        ext = photo.filename.split(".")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        with open(filepath, "wb") as f:
            shutil.copyfileobj(photo.file, f)
        photo_url = f"/uploads/complaints/{filename}"

    voice_note_url = None
    if voice_note:
        ext = "webm"
        if voice_note.filename and "." in voice_note.filename:
            ext = voice_note.filename.split(".")[-1]
        filename = f"{uuid.uuid4()}.{ext}"
        filepath = os.path.join(VOICE_DIR, filename)
        with open(filepath, "wb") as f:
            shutil.copyfileobj(voice_note.file, f)
        voice_note_url = f"/uploads/voice_notes/{filename}"

    complaint = Complaint(
        user_id=user.id,
        category=category,
        description=description,
        location=location,
        photo_url=photo_url,
        voice_note_url=voice_note_url,
    )
    db.add(complaint)
    db.commit()
    db.refresh(complaint)

    # Log the action
    log_activity(
        db,
        user_id=user.id,
        action="complaint_created",
        details=f"Complaint #{complaint.id}: {category}",
    )

    return complaint


@router.get("/my", response_model=List[ComplaintOut])
def my_complaints(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    return (
        db.query(Complaint)
        .filter(Complaint.user_id == user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )


@router.get("/all", response_model=List[ComplaintOut])
def all_complaints(db: Session = Depends(get_db), user: User = Depends(require_role("admin"))):
    return db.query(Complaint).order_by(Complaint.created_at.desc()).all()


@router.put("/{complaint_id}/status", response_model=ComplaintOut)
def update_status(
    complaint_id: int,
    data: ComplaintStatusUpdate,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    valid_statuses = ["Submitted", "Under Review", "In Progress", "Resolved"]
    if data.status not in valid_statuses:
        raise HTTPException(status_code=400, detail=f"Status must be one of {valid_statuses}")

    old_status = complaint.status
    complaint.status = data.status
    db.commit()
    db.refresh(complaint)

    # Log the status change (attributed to the citizen who filed it)
    log_activity(
        db,
        user_id=complaint.user_id,
        action="complaint_status_changed",
        details=f"Complaint #{complaint.id}: {old_status} → {data.status}",
    )

    return complaint
@router.delete("/{complaint_id}")
def delete_complaint(
    complaint_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    # Delete associated files
    if complaint.photo_url:
        photo_path = complaint.photo_url.replace("/uploads/", "app/uploads/")
        if os.path.exists(photo_path):
            try:
                os.remove(photo_path)
            except Exception:
                pass

    if complaint.voice_note_url:
        voice_path = complaint.voice_note_url.replace("/uploads/", "app/uploads/")
        if os.path.exists(voice_path):
            try:
                os.remove(voice_path)
            except Exception:
                pass

    # Log before deleting
    log_activity(
        db,
        user_id=user.id,
        action="complaint_deleted",
        details=f"Deleted complaint #{complaint_id}: {complaint.category}",
    )

    db.delete(complaint)
    db.commit()
    return {"message": "Complaint deleted successfully"}
@router.delete("/{complaint_id}/withdraw")
def withdraw_complaint(
    complaint_id: int,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    """Citizen withdraws their own complaint."""
    complaint = db.query(Complaint).filter(Complaint.id == complaint_id).first()
    if not complaint:
        raise HTTPException(status_code=404, detail="Complaint not found")

    # Citizens can only withdraw their own complaints
    if complaint.user_id != user.id:
        raise HTTPException(status_code=403, detail="You can only withdraw your own complaints")

    # Can't withdraw if already being handled
    if complaint.status in ("In Progress", "Resolved"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot withdraw a complaint that is '{complaint.status}'. Contact admin.",
        )

    # Delete associated files
    if complaint.photo_url:
        photo_path = complaint.photo_url.replace("/uploads/", "app/uploads/")
        if os.path.exists(photo_path):
            try:
                os.remove(photo_path)
            except Exception:
                pass

    if complaint.voice_note_url:
        voice_path = complaint.voice_note_url.replace("/uploads/", "app/uploads/")
        if os.path.exists(voice_path):
            try:
                os.remove(voice_path)
            except Exception:
                pass

    log_activity(
        db,
        user_id=user.id,
        action="complaint_withdrawn",
        details=f"Citizen withdrew complaint #{complaint_id}: {complaint.category}",
    )

    db.delete(complaint)
    db.commit()
    return {"message": "Complaint withdrawn successfully"}