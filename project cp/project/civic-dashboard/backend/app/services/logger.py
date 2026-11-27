from sqlalchemy.orm import Session
from ..models import ActivityLog


def log_activity(
    db: Session,
    user_id: int = None,
    action: str = "",
    details: str = "",
    ip_address: str = None,
):
    """
    Record an activity in the database.
    Silently fails if something goes wrong (won't break the main request).
    """
    try:
        log = ActivityLog(
            user_id=user_id,
            action=action,
            details=details[:500] if details else None,
            ip_address=ip_address,
        )
        db.add(log)
        db.commit()
    except Exception as e:
        print(f"[LOGGER ERROR] {e}")
        db.rollback()