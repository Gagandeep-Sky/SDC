from sqlalchemy import create_engine, Column, Integer, String, Text, DateTime, ForeignKey, Float
from sqlalchemy.orm import declarative_base, relationship
from datetime import datetime

# 1. Setup the Database Connection
SQLALCHEMY_DATABASE_URL = "sqlite:///./spgs_platform.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})
Base = declarative_base()

# 2. Define the Officer Table
class Officer(Base):
    __tablename__ = "officers"

    # FIXED: Wrapped Integer in Column()
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    department = Column(String, index=True)
    region = Column(String)
    
    # Anti-Corruption Tracking Stats
    risk_score = Column(Float, default=0.0)
    complaints_resolved = Column(Integer, default=0)
    complaints_delayed = Column(Integer, default=0)

    # Link to their complaints
    complaints = relationship("Complaint", back_populates="assigned_officer")

# 3. Define the Complaint Table
class Complaint(Base):
    __tablename__ = "complaints"

    id = Column(String, primary_key=True, index=True) 
    citizen_text = Column(Text, nullable=False)
    
    # AI Generated Fields
    category = Column(String, index=True)
    urgency_score = Column(Integer)
    entities_extracted = Column(Text) 
    
    # Tracking Status
    status = Column(String, default="Pending") 
    created_at = Column(DateTime, default=datetime.utcnow)
    resolved_at = Column(DateTime, nullable=True)
    
    # Foreign Key linking to the Officer
    officer_id = Column(Integer, ForeignKey("officers.id"), nullable=True)
    assigned_officer = relationship("Officer", back_populates="complaints")

# 4. Generate the Tables
Base.metadata.create_all(bind=engine)