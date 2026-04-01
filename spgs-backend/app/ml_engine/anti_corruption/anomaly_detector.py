from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import func
from app.db import models

def run_corruption_audit(db: Session):
    """
    Scans the database for systemic delays and department bottlenecks.
    Updates Officer Risk Scores (if assigned) and flags suspicious activity.
    """
    now = datetime.utcnow()
    
    # 1. Detect Systemic Delays (Complaints pending for more than 2 days)
    delay_threshold = now - timedelta(days=2)
    
    delayed_complaints = db.query(models.Complaint).filter(
        models.Complaint.status == "Pending",
        models.Complaint.created_at < delay_threshold
    ).all()
    
    flagged_ids = [c.id for c in delayed_complaints]

    # 2. Detect Department Spikes (Which departments have the most pending issues?)
    # This groups complaints by category and counts them
    spikes = db.query(
        models.Complaint.category, 
        func.count(models.Complaint.id).label('pending_count')
    ).filter(
        models.Complaint.status == "Pending"
    ).group_by(models.Complaint.category).all()
    
    department_health = {dept: count for dept, count in spikes}

    return {
        "audit_timestamp": now.isoformat(),
        "total_delayed_flags": len(flagged_ids),
        "flagged_complaint_ids": flagged_ids,
        "department_bottlenecks": department_health,
        "action_required": len(flagged_ids) > 0
    }