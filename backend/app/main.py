import datetime
import os
from typing import Optional

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse
from pydantic import BaseModel

from app.services import classification, translation
from app.utils.helpers import IST, LANGUAGES

app = FastAPI(title="SVARA-AI API")

# allow_credentials must stay False with a wildcard origin: browsers reject
# "Access-Control-Allow-Origin: *" on credentialed requests.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)

tickets_db = {}

STATUSES = ("open", "acknowledged", "in_progress", "resolved", "closed")

# urgency (1..4) -> the priority label the frontend speaks
PRIORITY_BY_URGENCY = {1: "low", 2: "medium", 3: "high", 4: "urgent"}

DEPARTMENT_BY_CATEGORY = {
    "water": "BWSSB / Water Board",
    "roads": "PWD / Public Works Dept",
    "electricity": "BESCOM / Local Electricity Board",
    "sanitation": "PWD / Sanitation Cell",
    "health": "Health Department",
    "education": "Education Department",
    "other": "General Administration",
}


def now_iso() -> str:
    """Timestamps are IST so judges and citizens see local time."""
    return datetime.datetime.now(IST).isoformat(timespec="seconds")


class TriageRequest(BaseModel):
    text: str
    language: Optional[str] = "kn"
    source_language: Optional[str] = "kn-IN"


class TicketCreate(BaseModel):
    citizen_name: str
    citizen_phone: Optional[str] = "0000000000"
    user_name: Optional[str] = None
    user_phone: Optional[str] = None
    email: Optional[str] = None
    transcript: str
    transcript_corrected: Optional[str] = None
    english_translation: Optional[str] = None
    language: Optional[str] = "kn-IN"
    category: Optional[str] = "other"
    priority: Optional[str] = "medium"
    urgency: Optional[int] = 2
    queue: Optional[str] = "general"
    department: Optional[str] = "General Administration"


class StatusUpdate(BaseModel):
    status: str
    remarks: Optional[str] = ""


@app.post("/api/triage")
@app.post("/triage")
def analyze_triage(req: TriageRequest):
    """Translate via the failover chain, then triage with the multilingual rules.

    Sync def on purpose: FastAPI runs it in a worker thread, so a slow
    translation provider can never block the event loop.
    """
    if not req.text or not req.text.strip():
        raise HTTPException(status_code=400, detail="Text field cannot be empty.")

    language = req.source_language or req.language or "kn"
    english = translation.to_english(req.text, language)
    english_text = english["text"] or req.text

    verdict = classification.heuristic_analyze(req.text, english_text, language)
    category = verdict["category"]
    urgency = verdict["urgency"]
    priority = PRIORITY_BY_URGENCY.get(urgency, "medium")

    return {
        "original_transcript": req.text,
        "english_translation": english_text,
        "category": category,
        "sentiment": verdict["sentiment"],
        "priority": priority,
        "urgency": urgency,
        "queue": verdict["queue"],
        "confidence": verdict["confidence"],
        "needs_human_review": verdict["needs_human_review"],
        "department": DEPARTMENT_BY_CATEGORY.get(category, "General Administration"),
        "priority_reason": f"System assessed {priority} priority for {category} department routing.",
        "translated_by": english["provider"],
        "language": req.language or language,
    }


@app.post("/api/tickets")
@app.post("/tickets")
def create_ticket(ticket: TicketCreate):
    # max(existing)+1, not len()+1: len() re-issues a code after any deletion.
    numbers = [int(k.split("-")[1]) for k in tickets_db if k.startswith("TKT-")]
    ticket_id = f"TKT-{max(numbers) + 1 if numbers else 1001}"
    stamp = now_iso()

    name = ticket.citizen_name or ticket.user_name or "Anonymous"
    phone = ticket.citizen_phone or ticket.user_phone or "0000000000"
    summary = ticket.transcript_corrected or ticket.english_translation or ticket.transcript

    record = {
        "id": ticket_id,
        "ticket_code": ticket_id,
        "citizen_name": name,
        "user_name": name,
        "citizen_phone": phone,
        "user_phone": phone,
        "email": ticket.email,
        "transcript": ticket.transcript,
        "transcript_corrected": summary,
        "english_translation": summary,
        "language": ticket.language,
        "category": ticket.category or "other",
        "priority": ticket.priority or "medium",
        "urgency": ticket.urgency or 2,
        "status": "open",
        "queue": ticket.queue or "general",
        "department": ticket.department or "General Administration",
        "created_at": stamp,
        "history": [
            {
                "status": "open",
                "old_status": "none",
                "new_status": "open",
                "remarks": "Ticket created via SVARA-AI Multilingual Intake.",
                "timestamp": stamp,
                "actor": "System",
            }
        ],
    }

    tickets_db[ticket_id] = record
    return record


@app.get("/api/tickets")
@app.get("/tickets")
def list_tickets():
    return list(tickets_db.values())


@app.get("/api/tickets/{ticket_code}")
@app.get("/tickets/{ticket_code}")
def get_ticket(ticket_code: str):
    record = tickets_db.get(ticket_code)
    if not record:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_code} not found.")
    return record


@app.patch("/api/tickets/{ticket_code}/status")
@app.patch("/tickets/{ticket_code}/status")
def update_status(ticket_code: str, body: StatusUpdate):
    record = tickets_db.get(ticket_code)
    if not record:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_code} not found.")
    if body.status not in STATUSES:
        raise HTTPException(status_code=400, detail=f"status must be one of {list(STATUSES)}")

    old_status = record["status"]
    record["status"] = body.status
    stamp = now_iso()

    record.setdefault("history", []).append(
        {
            "status": body.status,
            "old_status": old_status,
            "new_status": body.status,
            "remarks": body.remarks or f"Status updated to {body.status}",
            "timestamp": stamp,
            "actor": "Admin User",
        }
    )

    return record


@app.get("/health", tags=["meta"])
def health():
    """What is actually wired right now — no optimistic labels."""
    return {
        "status": "ok",
        "tickets": len(tickets_db),
        "translation": translation.slot_status(),
        "classification": "heuristic (multilingual rules)",
        "languages": LANGUAGES,
    }


@app.get("/", response_class=HTMLResponse, tags=["meta"])
def index():
    return """<!doctype html>
<html><head><meta charset="utf-8"><title>SVARA-AI API</title>
<style>
 body{font-family:system-ui,sans-serif;margin:0;padding:40px;background:#0f172a;color:#e2e8f0}
 h1{margin:0 0 4px;font-size:26px} p{color:#94a3b8;margin:0 0 24px}
 a{display:block;padding:12px 16px;margin:8px 0;background:#1e293b;border:1px solid #334155;
   border-radius:10px;color:#7dd3fc;text-decoration:none}
 a:hover{background:#334155} code{color:#fbbf24}
</style></head><body>
<h1>SVARA-AI — Backend</h1>
<p>
 Backend only. Frontend runs on <code>http://127.0.0.1:5173</code>.
</p>
<a href="/docs">/docs — interactive API</a>
<a href="/health">/health — live wiring</a>
<a href="/api/tickets">/api/tickets — all tickets</a>
<a href="/openapi.json">/openapi.json — schema</a>
</body></html>"""


if __name__ == "__main__":
    import argparse

    import uvicorn

    parser = argparse.ArgumentParser(description="Run the SVARA-AI API")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=int(os.getenv("PORT", "8001")))
    args = parser.parse_args()
    uvicorn.run("app.main:app", host=args.host, port=args.port, reload=bool(os.getenv("RELOAD")))
