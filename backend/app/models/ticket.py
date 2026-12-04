"""The frozen ticket. This is the contract with the dashboard and the database.

FROZEN_TICKET_KEYS is asserted by the tests and by the PATCH/add paths: no route,
service or store may add, remove or rename a key after the handshake.
"""

from __future__ import annotations

from typing import Any

from app.models.department import CATEGORY_TO_QUEUE
from app.utils.helpers import next_id, now

FROZEN_TICKET_KEYS: tuple[str, ...] = (
    "id",
    "created_at",
    "updated_at",
    "language",
    "transcript",
    "transcript_corrected",
    "category",
    "urgency",
    "sentiment",
    "queue",
    "confidence",
    "needs_human_review",
    "status",
    "ward",
    "lat",
    "lng",
    "citizen_name",
    "citizen_phone",
    "audio_url",
    "spike_id",
    "corrections",
)


def build_ticket(**kw: Any) -> dict[str, Any]:
    """Single place that decides the shape. Nothing else may add keys."""
    tid = kw.get("id") or next_id()
    stamp = kw.get("created_at") or now()
    category = kw.get("category") or "other"
    return {
        "id": tid,
        "created_at": stamp,
        "updated_at": kw.get("updated_at") or stamp,
        "language": kw.get("language") or "kn",
        "transcript": kw.get("transcript") or "",
        "transcript_corrected": kw.get("transcript_corrected"),
        "category": category,
        "urgency": int(kw.get("urgency") or 2),
        "sentiment": kw.get("sentiment") or "neutral",
        "queue": kw.get("queue") or CATEGORY_TO_QUEUE.get(category, "general"),
        "confidence": round(float(kw.get("confidence") or 0.0), 2),
        "needs_human_review": bool(kw.get("needs_human_review") or False),
        "status": kw.get("status") or "open",
        "ward": kw.get("ward"),
        "lat": kw.get("lat"),
        "lng": kw.get("lng"),
        "citizen_name": kw.get("citizen_name"),
        "citizen_phone": kw.get("citizen_phone"),
        "audio_url": kw.get("audio_url"),
        "spike_id": kw.get("spike_id"),
        "corrections": list(kw.get("corrections") or []),
    }
