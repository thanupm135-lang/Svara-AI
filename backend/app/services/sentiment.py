"""Sentiment for kn/hi/ta/te/en, with the LLM's answer respected when present."""

from __future__ import annotations

from app.models.department import SENTIMENTS

ANGRY_WORDS = ["ಸಾಕು", "ಬಹುತ್ ಖರಾಬ್", "बहुत खराब", "மோசம்", "చాలా", "angry", "ಹಾಳು", "ಶಿಕ್ಷೆ"]
WORRIED_WORDS = ["ಭಯ", "डर", "பயம்", "భయం", "afraid", "worried", "ಚಿಂತೆ", "चिंता"]
GRATEFUL_WORDS = ["ಧನ್ಯವಾದ", "धन्यवाद", "நன்றி", "ధన్యవాదాలు", "thank"]


def detect_sentiment(text: str, urgency: int, given: str | None = None) -> str:
    """Cheap multilingual cues; urgency 4 reads as anger because citizens say so."""
    if given in SENTIMENTS:
        return given
    low = text.lower()
    if any(w.lower() in low for w in GRATEFUL_WORDS):
        return "grateful"
    if any(w.lower() in low for w in ANGRY_WORDS) or urgency == 4:
        return "angry"
    if any(w.lower() in low for w in WORRIED_WORDS) or urgency == 3:
        return "frustrated" if urgency == 3 else "worried"
    return "neutral"
