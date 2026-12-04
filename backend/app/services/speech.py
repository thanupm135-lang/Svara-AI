"""Speech to text with faster-whisper (small/int8 on CPU, no Docker, no cloud key)."""

from __future__ import annotations

import os
import time
from pathlib import Path
from typing import Any, Optional

_whisper = None
_error: Optional[str] = None


class SpeechError(RuntimeError):
    pass


def get_whisper():
    """Lazily load the model once. First call downloads ~460 MB from HuggingFace."""
    global _whisper, _error
    if _whisper is not None:
        return _whisper
    try:
        from faster_whisper import WhisperModel
    except Exception as exc:  # pragma: no cover - install dependent
        _error = f"faster-whisper is not installed ({exc}). pip install faster-whisper"
        raise SpeechError(_error) from exc
    try:
        _whisper = WhisperModel(
            os.getenv("WHISPER_MODEL", "small"),
            device=os.getenv("WHISPER_DEVICE", "cpu"),
            compute_type=os.getenv("WHISPER_COMPUTE", "int8"),
            download_root=os.getenv("WHISPER_CACHE") or None,
        )
    except Exception as exc:  # pragma: no cover - model fetch/network
        _error = f"could not load model: {exc}"
        raise SpeechError(_error) from exc
    return _whisper


def transcribe(path: Path, language: Optional[str] = None) -> dict[str, Any]:
    if not Path(path).exists():
        raise SpeechError(f"no such audio file: {path}")
    model = get_whisper()
    started = time.perf_counter()
    try:
        segments, info = model.transcribe(
            str(path),
            language=language,
            beam_size=int(os.getenv("WHISPER_BEAM", "5")),
            vad_filter=True,
            condition_on_previous_text=False,
        )
        segs = [
            {"start": round(s.start, 2), "end": round(s.end, 2), "text": s.text.strip()}
            for s in segments
        ]
    except Exception as exc:
        raise SpeechError(f"could not decode or transcribe this audio: {exc}") from exc
    latency_ms = int((time.perf_counter() - started) * 1000)

    text = " ".join(s["text"] for s in segs).strip()
    detected = getattr(info, "language", language) or language
    return {
        "transcript": text,
        "language": detected,
        "language_probability": round(float(getattr(info, "language_probability", 0.0) or 0.0), 3),
        "duration_s": round(float(getattr(info, "duration", 0.0) or 0.0), 2),
        "segments": segs,
        "latency_ms": latency_ms,
        "model": os.getenv("WHISPER_MODEL", "small"),
        "compute_type": os.getenv("WHISPER_COMPUTE", "int8"),
        "empty": text == "",
    }
