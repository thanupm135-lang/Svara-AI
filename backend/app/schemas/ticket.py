"""Ticket request bodies plus the enum vocabulary used in validation."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field

Language = Literal["kn", "hi", "ta", "te", "en"]
Category = Literal["water", "roads", "electricity", "sanitation", "health", "education", "other"]
Sentiment = Literal["neutral", "frustrated", "angry", "worried", "grateful"]
Queue = Literal["bwssb", "pwd", "bescom", "health", "education", "general"]
Status = Literal["open", "acknowledged", "in_progress", "resolved"]


class TicketIn(BaseModel):
    transcript: str = Field(min_length=1)
    language: str = "kn"
    transcript_corrected: Optional[str] = None
    category: Optional[Category] = None
    urgency: Optional[int] = Field(default=None, ge=1, le=4)
    sentiment: Optional[Sentiment] = None
    queue: Optional[Queue] = None
    confidence: Optional[float] = Field(default=None, ge=0, le=1)
    needs_human_review: Optional[bool] = None
    status: Optional[Status] = None
    ward: Optional[str] = None
    lat: Optional[float] = None
    lng: Optional[float] = None
    citizen_name: Optional[str] = None
    citizen_phone: Optional[str] = None
    audio_url: Optional[str] = None
    spike_id: Optional[str] = None


class TicketPatch(BaseModel):
    """Correction loop: fix the transcript, optionally re-run analysis on the fix."""

    transcript_corrected: Optional[str] = None
    category: Optional[Category] = None
    urgency: Optional[int] = Field(default=None, ge=1, le=4)
    sentiment: Optional[Sentiment] = None
    queue: Optional[Queue] = None
    confidence: Optional[float] = Field(default=None, ge=0, le=1)
    needs_human_review: Optional[bool] = None
    status: Optional[Status] = None
    ward: Optional[str] = None
    reviewed_by: Optional[str] = None
    reanalyze: bool = True
