"""Ticket store. In-memory for the demo — this is the ONE file a teammate swaps for SQLite.

The JSON shape is the contract, not the store: whatever you put here must keep
returning the frozen keys from app.models.ticket.

    TICKETS: dict[str, dict]   seeded with 8 realistic tickets
    get / all / put / page / stats
"""

from __future__ import annotations

from collections import Counter
from datetime import datetime, timedelta
from typing import Any, Optional

from app.models.ticket import build_ticket
from app.utils.helpers import IST, sync_seq

TICKETS: dict[str, dict[str, Any]] = {}


def get(ticket_id: str) -> Optional[dict[str, Any]]:
    return TICKETS.get(ticket_id)


def all() -> list[dict[str, Any]]:
    return list(TICKETS.values())


def put(ticket: dict[str, Any]) -> dict[str, Any]:
    TICKETS[ticket["id"]] = ticket
    return ticket


def filter(
    language: Optional[str] = None,
    queue: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    needs_review: Optional[bool] = None,
    spike_id: Optional[str] = None,
) -> list[dict[str, Any]]:
    rows = all()
    if language:
        rows = [t for t in rows if t["language"] == language]
    if queue:
        rows = [t for t in rows if t["queue"] == queue]
    if category:
        rows = [t for t in rows if t["category"] == category]
    if status:
        rows = [t for t in rows if t["status"] == status]
    if needs_review is not None:
        rows = [t for t in rows if t["needs_human_review"] is needs_review]
    if spike_id:
        rows = [t for t in rows if t["spike_id"] == spike_id]
    rows.sort(key=lambda t: t["created_at"], reverse=True)
    return rows


def stats(rows: list[dict[str, Any]]) -> dict[str, Any]:
    return {
        "by_language": dict(Counter(t["language"] for t in rows)),
        "by_queue": dict(Counter(t["queue"] for t in rows)),
        "by_status": dict(Counter(t["status"] for t in rows)),
        "needs_review": sum(1 for t in rows if t["needs_human_review"]),
        "urgent": sum(1 for t in rows if t["urgency"] == 4),
    }


def seed() -> None:
    """8 realistic tickets so the dashboard is never empty in front of judges."""
    today = datetime.now(IST)
    rows = [
        dict(
            id="TKT-1001", language="kn",
            transcript="ನಮ್ಮ ಬೀದಿಯಲ್ಲಿ ಮೂರು ದಿನಗಳಿಂದ ನೀರಿನ ಪೈಪ್ ಸೋರುತ್ತಿದೆ, ರಸ್ತೆ ಎಲ್ಲಾ ಹಾಳಾಗಿದೆ.",
            category="water", urgency=3, sentiment="frustrated", queue="bwssb",
            confidence=0.88, ward="Ward 74 - HSR Layout", lat=12.9121, lng=77.6446,
            citizen_name="Rekha", citizen_phone="+9198xxxxxx21", status="acknowledged",
            created_at=(today - timedelta(hours=20)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1002", language="hi",
            transcript="स्कूल के पास वाली गली में कचरा दो हफ्ते से नहीं उठाया गया, बहुत बदबू आ रही है।",
            category="sanitation", urgency=2, sentiment="frustrated", queue="pwd",
            confidence=0.81, ward="Ward 151 - Bellandur", lat=12.9307, lng=77.6784,
            citizen_name="Imran", citizen_phone="+9198xxxxxx45", status="open",
            created_at=(today - timedelta(hours=14)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1003", language="ta",
            transcript="எங்கள் தெருவில் தெரு விளக்கு மூன்று நாட்களாக எரியவில்லை, இரவில் பயமாக இருக்கிறது.",
            category="electricity", urgency=3, sentiment="worried", queue="bescom",
            confidence=0.77, ward="Ward 88 - Koramangala", lat=12.9352, lng=77.6245,
            citizen_name="Kavitha", citizen_phone="+9198xxxxxx07", status="in_progress",
            created_at=(today - timedelta(hours=9)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1004", language="te",
            transcript="మా కాలనీలో రెండు రోజులుగా తాగునీరు రావడం లేదు, పిల్లలు ఇబ్బంది పడుతున్నారు.",
            category="water", urgency=4, sentiment="angry", queue="bwssb",
            confidence=0.91, ward="Ward 74 - HSR Layout", lat=12.9105, lng=77.6412,
            citizen_name="Suresh", citizen_phone="+9198xxxxxx33", status="open",
            created_at=(today - timedelta(hours=5)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1005", language="kn",
            transcript="ಆಸ್ಪತ್ರೆಯಲ್ಲಿ ಡಾಕ್ಟರ್ ಇಲ್ಲ, ಜ್ವರ ಬಂದ ಮಗುವನ್ನು ಕಳುಹಿಸಿದ್ದೇವೆ, ಯಾರೂ ನೋಡಿಲ್ಲ.",
            category="health", urgency=4, sentiment="angry", queue="health",
            confidence=0.58, needs_human_review=True, ward="Ward 120 - Jayanagar",
            lat=12.9250, lng=77.5938, citizen_name="Manjunath",
            citizen_phone="+9198xxxxxx68", status="open",
            created_at=(today - timedelta(hours=3)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1006", language="hi",
            transcript="मुख्य सड़क पर बहुत बड़ा गड्ढा है, कल एक बाइक वाला गिर गया।",
            category="roads", urgency=4, sentiment="worried", queue="pwd",
            confidence=0.86, ward="Ward 151 - Bellandur", lat=12.9299, lng=77.6760,
            citizen_name="Priya", citizen_phone="+9198xxxxxx12", status="open",
            created_at=(today - timedelta(hours=2)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1007", language="ta",
            transcript="தண்ணீர் குழாய் உடைந்து இரண்டு நாட்களாக சாலையில் தண்ணீர் ஓடுகிறது.",
            category="water", urgency=3, sentiment="frustrated", queue="bwssb",
            confidence=0.74, ward="Ward 88 - Koramangala", lat=12.9330, lng=77.6201,
            citizen_name="Arun", citizen_phone="+9198xxxxxx90", status="acknowledged",
            created_at=(today - timedelta(hours=1)).isoformat(timespec="seconds"),
        ),
        dict(
            id="TKT-1008", language="te",
            transcript="పాఠశాలలో ఉపాధ్యాయులు రావటం లేదు, పిల్లలు రోజూ సెలవు పెడుతున్నారు.",
            category="education", urgency=2, sentiment="neutral", queue="education",
            confidence=0.64, needs_human_review=True, ward="Ward 120 - Jayanagar",
            lat=12.9268, lng=77.5901, citizen_name="Lakshmi",
            citizen_phone="+9198xxxxxx55", status="open",
            created_at=(today - timedelta(minutes=42)).isoformat(timespec="seconds"),
        ),
    ]
    for row in rows:
        put(build_ticket(**row))
    sync_seq(TICKETS.keys())


seed()
