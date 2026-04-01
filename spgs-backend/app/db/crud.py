from sqlalchemy.orm import Session
from . import models
import uuid
import json

def create_complaint(db: Session, citizen_text: str, ai_analysis: dict):
    """
    Takes the raw text and the AI's output and saves it as a new Complaint in the database.
    """
    # Create a unique, trackable ID for the citizen
    complaint_id = f"SPGS-{str(uuid.uuid4())[:8].upper()}"
    
    # Create the database object
    db_complaint = models.Complaint(
        id=complaint_id,
        citizen_text=citizen_text,
        category=ai_analysis["assigned_department"],
        urgency_score=ai_analysis["urgency_score"],
        # Convert the Python list of entities into a string so SQL can store it
        entities_extracted=json.dumps(ai_analysis["extracted_entities"]),
        status="Pending"
    )
    
    # Save it to the database
    db.add(db_complaint)
    db.commit()
    db.refresh(db_complaint) # Reload it to get the generated timestamps
    
    return db_complaint

def get_complaint(db: Session, complaint_id: str):
    """
    Retrieves a specific complaint by its public ID.
    """
    return db.query(models.Complaint).filter(models.Complaint.id == complaint_id).first()

def get_all_complaints(db: Session, skip: int = 0, limit: int = 100):
    """
    Retrieves a list of all complaints, ordered by newest first.
    Used for the Public Dashboard.
    """
    return db.query(models.Complaint).order_by(models.Complaint.created_at.desc()).offset(skip).limit(limit).all()