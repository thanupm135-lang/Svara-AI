"""Complaint intake: audio -> transcript (+ English), transcript -> triage fields."""

from __future__ import annotations

import uuid
from pathlib import Path
from typing import Any, Optional

from fastapi import APIRouter, File, Form, HTTPException, UploadFile

from app.schemas.complaint import AnalyzeIn
from app.services import classification, speech, translation
from app.utils.helpers import AUDIO_SUFFIXES, LANGUAGES, UPLOAD_DIR

router = APIRouter(prefix="/api", tags=["complaint"])


@router.post("/transcribe", summary="1. audio -> transcript")
async def transcribe(
    file: UploadFile = File(..., description="8-12 s clip, wav/m4a/mp3"),
    language: Optional[str] = Form(default=None, description="kn|hi|ta|te|en, blank = auto"),
) -> dict[str, Any]:
    suffix = Path(file.filename or "clip.m4a").suffix.lower() or ".m4a"
    if suffix not in AUDIO_SUFFIXES:
        raise HTTPException(415, f"unsupported audio type {suffix}")
    lang = (language or "").strip() or None
    if lang and lang not in LANGUAGES:
        raise HTTPException(400, f"language must be one of {list(LANGUAGES)}")

    blob = await file.read()
    if not blob:
        raise HTTPException(400, "empty upload")

    # keep the clip: audio_url on the ticket has to point somewhere real
    stored = UPLOAD_DIR / f"{uuid.uuid4().hex}{suffix}"
    stored.write_bytes(blob)

    try:
        result = speech.transcribe(stored, lang)
    except speech.SpeechError as exc:
        message = str(exc)
        raise HTTPException(503 if "load model" in message or "not installed" in message else 422, message)

    english = translation.to_english(result["transcript"], result["language"] or lang or "kn")
    return {
        **result,
        "audio_url": f"/uploads/{stored.name}",
        "text_en": english["text"],
        "translated_by": english["provider"],
    }


@router.post("/analyze", summary="2. transcript -> triage fields")
def analyze_route(body: AnalyzeIn) -> dict[str, Any]:
    language = body.language or "kn"
    return {"language": language, **classification.analyze(body.transcript, language)}
