"""Tickets: create (auto-triaged), list (dashboard), patch (correction loop), get by id."""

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


@router.get("/tickets/{ticket_id}", summary="4b. get single ticket")
def get_ticket(ticket_id: str) -> dict[str, Any]:
    ticket = db.get(ticket_id)
    if ticket is None:
        all_tickets = db.filter()
        ticket = next(
            (
                t for t in all_tickets
                if t.get("ticket_code") == ticket_id
                or str(t.get("id")) == str(ticket_id)
            ),
            None,
        )

    if ticket is None:
        raise HTTPException(status_code=404, detail=f"Ticket {ticket_id} not found")

    return ticket


@router.patch("/tickets/{ticket_id}", summary="5. transcript correction + re-analysis")
def patch_ticket(ticket_id: str, body: TicketPatch) -> dict[str, Any]:
    ticket = db.get(ticket_id)
    if ticket is None:
        raise HTTPException(404, f"no ticket {ticket_id}")

    given = body.model_dump(exclude_unset=True, exclude={"reanalyze", "reviewed_by"})
    if not given:
        raise HTTPException(400, f"no updates provided for ticket {ticket_id}")