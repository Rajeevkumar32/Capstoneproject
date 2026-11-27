from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from sqlalchemy import func, desc
from datetime import datetime, timedelta

from ..database import get_db
from ..models import User, ActivityLog, Complaint, Dataset
from ..auth import require_role

router = APIRouter(prefix="/admin", tags=["Admin"])


@router.get("/activity")
def get_activity(
    limit: int = 100,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Recent activity — ONLY from citizens/analysts (not admins)."""
    logs = (
        db.query(ActivityLog, User)
        .outerjoin(User, ActivityLog.user_id == User.id)
        .filter(User.role.in_(["citizen", "analyst"]))
        .order_by(desc(ActivityLog.created_at))
        .limit(limit)
        .all()
    )

    recent = [
        {
            "id": log.id,
            "user_name": u.name if u else "Unknown",
            "user_email": u.email if u else "—",
            "user_role": u.role if u else "—",
            "action": log.action,
            "details": log.details,
            "created_at": log.created_at,
        }
        for log, u in logs
    ]

    return {"recent_activity": recent}


@router.get("/users-stats")
def get_users_stats(
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Per-user summary stats — citizens and analysts only."""
    users = (
        db.query(User)
        .filter(User.role.in_(["citizen", "analyst"]))
        .all()
    )
    result = []

    for u in users:
        total_logins = (
            db.query(ActivityLog)
            .filter(ActivityLog.user_id == u.id, ActivityLog.action == "login")
            .count()
        )
        total_actions = (
            db.query(ActivityLog).filter(ActivityLog.user_id == u.id).count()
        )
        last_login_log = (
            db.query(ActivityLog)
            .filter(ActivityLog.user_id == u.id, ActivityLog.action == "login")
            .order_by(desc(ActivityLog.created_at))
            .first()
        )
        total_complaints = (
            db.query(Complaint).filter(Complaint.user_id == u.id).count()
        )
        total_datasets = (
            db.query(Dataset).filter(Dataset.uploaded_by == u.id).count()
        )

        result.append({
            "id": u.id,
            "name": u.name,
            "email": u.email,
            "role": u.role,
            "created_at": u.created_at,
            "last_login": last_login_log.created_at if last_login_log else None,
            "total_logins": total_logins,
            "total_actions": total_actions,
            "total_complaints": total_complaints,
            "total_datasets": total_datasets,
        })

    return {"users": result}


@router.get("/activity-summary")
def activity_summary(
    days: int = 7,
    db: Session = Depends(get_db),
    user: User = Depends(require_role("admin")),
):
    """Daily action counts over last N days — citizens/analysts only."""
    since = datetime.utcnow() - timedelta(days=days)

    rows = (
        db.query(
            func.date(ActivityLog.created_at).label("date"),
            ActivityLog.action,
            func.count(ActivityLog.id).label("count"),
        )
        .join(User, ActivityLog.user_id == User.id)
        .filter(
            ActivityLog.created_at >= since,
            User.role.in_(["citizen", "analyst"]),
        )
        .group_by(func.date(ActivityLog.created_at), ActivityLog.action)
        .all()
    )

    by_date = {}
    for date, action, count in rows:
        date_str = str(date)
        if date_str not in by_date:
            by_date[date_str] = {}
        by_date[date_str][action] = count

    chart_data = [
        {"date": date, **actions} for date, actions in sorted(by_date.items())
    ]

    action_counts = (
        db.query(ActivityLog.action, func.count(ActivityLog.id))
        .join(User, ActivityLog.user_id == User.id)
        .filter(
            ActivityLog.created_at >= since,
            User.role.in_(["citizen", "analyst"]),
        )
        .group_by(ActivityLog.action)
        .all()
    )

    return {
        "daily": chart_data,
        "by_action": [{"action": a, "count": c} for a, c in action_counts],
    }