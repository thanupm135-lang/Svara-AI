"""A complaint is the raw thing a citizen said, before triage turns it into a ticket."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Optional

from app.utils.helpers import now


@dataclass
class Complaint:
    transcript: str
    language: str = "kn"
    audio_url: Optional[str] = None
    ward: Optional[str] = None
    citizen_name: Optional[str] = None
    citizen_phone: Optional[str] = None
    created_at: str = field(default_factory=now)

    def text(self) -> str:
        return self.transcript.strip()


@dataclass
class Correction:
    """One operator fix, appended to ticket['corrections']."""

    at: str
    by: str
    fields: list[str]
    reanalyzed: bool
    diff: dict

    def as_dict(self) -> dict:
        return {
            "at": self.at,
            "by": self.by,
            "fields": self.fields,
            "reanalyzed": self.reanalyzed,
            "diff": self.diff,
        }
