from transformers import pipeline
import logging

logger = logging.getLogger(__name__)

# Load the AI
logger.warning("🧠 Booting up the Hybrid AI Engine...")
classifier = pipeline("zero-shot-classification", model="typeform/distilbert-base-uncased-mnli")
logger.warning("✅ System Online!")

DEPARTMENTS = [
    "Public Works Dept (PWD)",
    "Electrical Dept",
    "Water & Sanitation Dept",
    "Public Health & Safety",
    "General Public Grievance",
    "Irrelevant/Nonsense"
]

URGENCY_LEVELS = {
    "immediate life-threatening emergency, severe hazard, or sparking power lines": 5,
    "major infrastructure disruption or high safety risk": 4,
    "medium priority standard issue": 3,
    "low priority routine maintenance like uncollected trash": 2,
    "very minor informational request": 1
}

# --- THE SAFETY NET ---
# If any of these words exist, we NEVER reject the ticket.
EMERGENCY_KEYWORDS = ["power line", "sparking", "fire", "emergency", "hospital", "life", "deadly", "accident", "blood"]

def analyze_complaint_text(text: str) -> dict:
    text_lower = text.lower()
    
    # 1. AI Department Check
    dept_result = classifier(text, DEPARTMENTS)
    assigned_department = dept_result['labels'][0]
    confidence = dept_result['scores'][0]

    # 2. Check for Emergency Keywords (The Safety Net)
    is_obvious_emergency = any(kw in text_lower for kw in EMERGENCY_KEYWORDS)

    # 3. Smart Rejection Logic
    # We only reject if:
    # (The AI thinks it's nonsense OR confidence is low) AND it's NOT an obvious emergency
    if (assigned_department == "Irrelevant/Nonsense" or confidence < 0.15) and not is_obvious_emergency:
        return {
            "assigned_department": "Rejected / Non-Civic Issue",
            "urgency_score": 0,
            "confidence": round(confidence * 100, 1),
            "extracted_entities": []
        }

    # 4. If it passed, force Department for clear keywords (Optional but helpful)
    if "power line" in text_lower or "sparking" in text_lower:
        assigned_department = "Electrical Dept"

    # 5. AI Urgency Check
    urgency_labels = list(URGENCY_LEVELS.keys())
    urgency_result = classifier(text, urgency_labels)
    top_urgency_label = urgency_result['labels'][0]
    urgency_score = URGENCY_LEVELS[top_urgency_label]
    
    # Safety Net: Force 5/5 if it's a sparking power line
    if "sparking" in text_lower and "power" in text_lower:
        urgency_score = 5

    return {
        "assigned_department": assigned_department,
        "urgency_score": urgency_score,
        "confidence": round(confidence * 100, 1),
        "extracted_entities": []
    }