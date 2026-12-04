"""Tickets: create (auto-triaged), list (dashboard), patch (correction loop)."""

from __future__ import annotations

from typing import Any, Optional

from fastapi import APIRouter, HTTPException

from app.database import db
from app.models.ticket import build_ticket
from app.schemas.ticket import TicketIn, TicketPatch
from app.services import classification
from app.utils.helpers import now

router = APIRouter(prefix="/api", tags=["ticket"])

TRIAGE_FIELDS = ("category", "urgency", "sentiment", "queue", "confidence", "needs_human_review")


@router.post("/tickets", status_code=201, summary="3. create ticket")
def create_ticket(body: TicketIn) -> dict[str, Any]:
    transcript = body.transcript_corrected or body.transcript
    auto = classification.analyze(transcript, body.language)

    ticket = build_ticket(
        language=body.language,
        transcript=body.transcript,
        transcript_corrected=body.transcript_corrected,
        category=body.category or auto["category"],
        urgency=body.urgency or auto["urgency"],
        sentiment=body.sentiment or auto["sentiment"],
        queue=body.queue or auto["queue"],
        confidence=body.confidence if body.confidence is not None else auto["confidence"],
        needs_human_review=(
            body.needs_human_review
            if body.needs_human_review is not None
            else auto["needs_human_review"]
        ),
        status=body.status or "open",
        ward=body.ward,
        lat=body.lat,
        lng=body.lng,
        citizen_name=body.citizen_name,
        citizen_phone=body.citizen_phone,
        audio_url=body.audio_url,
        spike_id=body.spike_id,
    )
    db.put(ticket)
    return ticket


@router.get("/tickets", summary="4. dashboard list")
def list_tickets(
    language: Optional[str] = None,
    queue: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
    needs_review: Optional[bool] = None,
    spike_id: Optional[str] = None,
    limit: int = 100,
) -> dict[str, Any]:
    rows = db.filter(
        language=language,
        queue=queue,
        category=category,
        status=status,
        needs_review=needs_review,
        spike_id=spike_id,
    )
    return {
        "count": len(rows),
        "tickets": rows[: max(1, min(limit, 500))],
        "stats": db.stats(rows),
    }


@router.patch("/tickets/{ticket_id}", summary="5. transcript correction + re-analysis")
def patch_ticket(ticket_id: str, body: TicketPatch) -> dict[str, Any]:
    ticket = db.get(ticket_id)
    if ticket is None:
        raise HTTPException(404, f"no ticket {ticket_id}")

    given = body.model_dump(exclude_unset=True, exclude={"reanalyze", "reviewed_by"})
    if not given:
        raise HTTPException(400, "nothing to update")

    def snapshot() -> dict[str, Any]:
        return {
            "category": ticket["category"],
            "urgency": ticket["urgency"],
            "sentiment": ticket["sentiment"],
            "queue": ticket["queue"],
            "confidence": ticket["confidence"],
            "needs_human_review": ticket["needs_human_review"],
            "transcript": ticket["transcript_corrected"] or ticket["transcript"],
        }

    before = snapshot()

    corrected_text = given.get("transcript_corrected")
    reanalyzed = False
    if corrected_text and body.reanalyze:
        auto = classification.analyze(corrected_text, ticket["language"])
        for key in TRIAGE_FIELDS:
            if key not in given:
                ticket[key] = auto[key]
        reanalyzed = True

    for key, value in given.items():
        if key == "transcript_corrected":
            if not str(value).strip():
                raise HTTPException(400, "transcript_corrected cannot be blank")
            ticket["transcript_corrected"] = str(value).strip()
        else:
            ticket[key] = value

    if ticket["urgency"] == 4 or ticket["confidence"] < 0.6:
        ticket["needs_human_review"] = True

    after = snapshot()
    diff = {k: {"from": before[k], "to": after[k]} for k in before if before[k] != after[k]}
    ticket["updated_at"] = now()
    ticket["corrections"].append(
        {
            "at": ticket["updated_at"],
            "by": body.reviewed_by or "operator",
            "fields": list(diff),
            "reanalyzed": reanalyzed,
            "diff": diff,
        }
    )
    return ticket
