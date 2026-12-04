"""Urgency from the complaint itself (1 routine .. 4 immediate danger), never from tone."""

from __future__ import annotations

URGENT_WORDS = ["ತಕ್ಷಣ", "तुरंत", "அவசர", "అత్యవసర", "urgent", "emergency", "ತಕ್ಷಣವೇ"]
DANGER_WORDS = ["ಅಪಾಯ", "खतरा", "ஆபத்து", "ప్రమాదం", "danger", "fell", "ಗಿರ", "गिर"]


def assess_urgency(text: str, strength: int = 0, given: int | None = None) -> int:
    if given is not None:
        return max(1, min(4, int(given)))
    low = text.lower()
    urgency = 2
    if strength >= 1 or any(w.lower() in low for w in URGENT_WORDS):
        urgency = 3
    if strength >= 3 or any(w.lower() in low for w in DANGER_WORDS):
        urgency = 4
    return urgency
