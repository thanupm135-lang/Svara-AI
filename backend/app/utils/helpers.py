"""Small shared helpers: clock, ids, language table, paths."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from pathlib import Path

IST = timezone(timedelta(hours=5, minutes=30))

# backend/app/utils/helpers.py -> backend/
BACKEND_DIR = Path(__file__).resolve().parents[2]
UPLOAD_DIR = BACKEND_DIR / "uploads"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

LANGUAGES = {"kn": "Kannada", "hi": "Hindi", "ta": "Tamil", "te": "Telugu", "en": "English"}

AUDIO_SUFFIXES = {".wav", ".mp3", ".m4a", ".ogg", ".opus", ".webm", ".flac", ".aac", ".3gp"}

_seq = 0


def now() -> str:
    """Timestamps are IST so judges see local time."""
    return datetime.now(IST).isoformat(timespec="seconds")


def next_id() -> str:
    global _seq
    _seq += 1
    return f"TKT-{1000 + _seq}"


def sync_seq(existing_ids) -> None:
    """Keep the counter ahead of seeded ids so a POST never collides."""
    global _seq
    numbers = [int(t.split("-")[1]) for t in existing_ids if t.startswith("TKT-")]
    if numbers:
        _seq = max(numbers) - 1000
