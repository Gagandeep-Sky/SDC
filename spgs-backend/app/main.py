from fastapi import FastAPI, Depends, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
import shutil
import os
import uuid

from app.ml_engine.anti_corruption.anomaly_detector import run_corruption_audit
from app.db import models, crud
from app.db.models import engine
from app.ml_engine.nlp.classification import analyze_complaint_text

# --- Database Dependency Helper ---
def get_db():
    from sqlalchemy.orm import sessionmaker
    SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
# -------------------------------------

# Create a folder to store the uploaded images on your server
os.makedirs("uploads", exist_ok=True)

# Initialize the FastAPI application
app = FastAPI(
    title="SPGS API",
    description="AI-Powered Public Grievance System Backend",
    version="1.0.0"
)

# Set up CORS (Cross-Origin Resource Sharing)
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Basic Health Endpoints ---
@app.get("/")
def read_root():
    return {
        "system": "SPGS Governance Intelligence Platform",
        "status": "Online",
        "message": "Welcome to the AI-Powered Public Grievance System API"
    }

@app.get("/api/v1/health")
def health_check():
    return {"status": "healthy", "active_modules": ["core_api"]}


# --- Core SPGS Endpoints ---

@app.post("/api/v1/complaints/submit")
def submit_complaint(
    text: str = Form(...),            # Requires text
    location: str = Form(None),       # Optional GPS string
    image: UploadFile = File(None),   # Optional Image file
    db: Session = Depends(get_db)
):
    """
    1. Receives Text, Location, and Image data.
    2. Saves the image locally in the 'uploads' folder.
    3. Analyzes combined text + location using AI.
    4. Saves to the Database.
    """
    image_path = None
    
    # 1. Save the Image (If the user attached one)
    if image:
        file_extension = image.filename.split(".")[-1]
        unique_filename = f"{uuid.uuid4()}.{file_extension}"
        image_path = f"uploads/{unique_filename}"
        
        with open(image_path, "wb") as buffer:
            shutil.copyfileobj(image.file, buffer)

    # 2. Combine Text and Location so the AI and Database can see both
    ai_input_text = text
    if location:
        ai_input_text = f"Location: {location} - Issue: {text}"

    # 3. Run the AI Analysis
    analysis_result = analyze_complaint_text(ai_input_text)
    
    # 4. Save to Database
    saved_complaint = crud.create_complaint(
        db=db, 
        citizen_text=ai_input_text, 
        ai_analysis=analysis_result
    )
    
    # 5. Return the result to the user
    return {
        "status": "success",
        "message": "Complaint successfully analyzed and logged.",
        "tracking_id": saved_complaint.id,
        "assigned_department": saved_complaint.category,
        "urgency_score": saved_complaint.urgency_score,
        "location_received": location,
        "image_saved_at": image_path
    }

# --- NEW: Resolve Complaint Endpoint ---
@app.put("/api/v1/complaints/{tracking_id}/resolve")
def resolve_complaint(tracking_id: str, db: Session = Depends(get_db)):
    """
    Allows a Department Official to mark a complaint as 'Resolved'.
    """
    # 1. Find the complaint in the database
    complaint = db.query(models.Complaint).filter(models.Complaint.id == tracking_id).first()
    
    if not complaint:
        return {"status": "error", "message": "Tracking ID not found."}
    
    # 2. Update the status
    complaint.status = "Resolved"
    db.commit()
    
    return {
        "status": "success",
        "message": f"Complaint {tracking_id} marked as resolved."
    }

@app.get("/api/v1/complaints/{tracking_id}")
def track_complaint(tracking_id: str, db: Session = Depends(get_db)):
    """
    Allows a citizen to enter their SPGS-ID and see the live status of their complaint.
    """
    complaint = crud.get_complaint(db=db, complaint_id=tracking_id)
    
    if not complaint:
        return {"status": "error", "message": "Tracking ID not found."}
        
    return {
        "status": "success",
        "data": complaint
    }

@app.get("/api/v1/complaints")
def get_dashboard_complaints(skip: int = 0, limit: int = 100, db: Session = Depends(get_db)):
    """
    Fetches all complaints for the Public Transparency Dashboard.
    """
    complaints = crud.get_all_complaints(db=db, skip=skip, limit=limit)
    return {
        "status": "success",
        "total_returned": len(complaints),
        "data": complaints
    }

@app.post("/api/v1/admin/run-audit")
def trigger_system_audit(db: Session = Depends(get_db)):
    """
    Triggers the Anti-Corruption Engine to scan the database for 
    delayed complaints and department bottlenecks.
    """
    audit_report = run_corruption_audit(db=db)
    
    return {
        "status": "success",
        "message": "Anti-Corruption audit completed.",
        "report": audit_report
    }