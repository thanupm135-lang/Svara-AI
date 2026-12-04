"""Triage: translate the transcript to English, then let the LLM (or keywords) decide.

Pipeline for one complaint:
    speak(kn/hi/ta/te) -> translate to English -> category + urgency + sentiment
                                              -> queue -> confidence -> review flag

Translation is a service call, not a ticket field: the frozen ticket shape is untouched.
"""

from __future__ import annotations

import os
from typing import Any, Optional

from app.models.department import CATEGORIES, CATEGORY_TO_QUEUE, SENTIMENTS
from app.services import routing, sentiment, translation, urgency
from app.utils.helpers import LANGUAGES

# Multilingual cues so the demo still classifies with no API key and no network.
HEURISTIC = {
    "water": [
        "ನೀರು", "पानी", "நீர்", "தண்ணீர்", "నీరు", "water", "pipe", "ಕುಡಿಯುವ",
        "ಪೈಪ್", "पाइप", "குழாய்", "నల్లా", "नल", "ಸೋರು", "रिसाव", "leak",
    ],
    "roads": [
        "ರಸ್ತೆ", "सड़क", "சாலை", "రోడ్డు", "road", "pothole", "ಗುಂಡಿ", "गड्ढा", "குழி", "గుంత",
    ],
    "electricity": [
        "ವಿದ್ಯುತ್", "बिजली", "மின்சாரம்", "విద్యుత్", "power", "light", "बत्ती",
        "ದೀಪ", "ವಿಳಕು", "விளக்கு", "దీపం", "ಕರೆಂಟ್", "transformer", "streetlight",
    ],
    "sanitation": ["ಕಸ", "कचरा", "குப்பை", "చెత్త", "garbage", "toilet", "ಶೌಚಾಲಯ", "trash"],
    "health": [
        "ಆಸ್ಪತ್ರೆ", "अस्पताल", "மருத்துவமனை", "ఆసుపత్రి", "hospital", "doctor",
        "ಜ್ವರ", "बुखार", "ஔಷಧ", "ಔಷಧ", "medicine",
    ],
    "education": ["ಶಾಲೆ", "स्कूल", "பள்ளி", "పాఠశాల", "school", "teacher", "ಶಿಕ್ಷಕ"],
}


def _score(text: str) -> dict[str, int]:
    low = (text or "").lower()
    return {cat: sum(1 for w in words if w.lower() in low) for cat, words in HEURISTIC.items()}


def heuristic_analyze(original: str, english: str = "", language: str = "kn") -> dict[str, Any]:
    """Keyword triage over both the original and its English rendering."""
    hits_original = _score(original)
    hits_english = _score(english)
    hits = {cat: hits_original[cat] + hits_english[cat] for cat in HEURISTIC}
    best = max(hits.values())
    category = max(hits, key=lambda c: hits[c]) if best > 0 else "other"
    strength = hits.get(category, 0)

    level = urgency.assess_urgency(f"{original} {english}", strength)
    feeling = sentiment.detect_sentiment(f"{original} {english}", level)
    confidence = min(0.82, 0.42 + 0.14 * strength) if category != "other" else 0.35
    return {
        "category": category,
        "urgency": level,
        "sentiment": feeling,
        "queue": routing.route_to_queue(category),
        "confidence": round(confidence, 2),
        "needs_human_review": confidence < 0.6 or level == 4,
        "summary": (english or original)[:120],
    }


SYSTEM_PROMPT = f"""You triage citizen complaints for a Bengaluru civic grievance system.
Return ONLY a JSON object, no prose, with exactly these keys:
  category: one of {list(CATEGORIES)}
  urgency: integer 1..4 (1 routine, 2 soon, 3 within 24h, 4 immediate danger)
  sentiment: one of {list(SENTIMENTS)}
  queue: one of ['bwssb', 'pwd', 'bescom', 'health', 'education', 'general']
  confidence: number 0.0..1.0, how sure you are about category
  needs_human_review: boolean, true if confidence < 0.6 or urgency == 4 or the complaint is unclear
  summary: one English sentence, max 20 words

Rules:
- The complaint is given in English when translation worked, with the original underneath.
- Judge urgency from what happened, not from the citizen's wording style.
- Keep the citizen's original transcript untouched; you never rewrite it.
- If the complaint covers several departments, pick the one that must act first.
- Water supply/pipes -> bwssb. Roads, footpaths, garbage -> pwd. Power/streetlights -> bescom.
"""


def llm_triage(original: str, english: str, language: str) -> Optional[dict[str, Any]]:
    """Returns None when there is no key or no network, so the caller falls back."""
    if not os.getenv("OPENAI_API_KEY"):
        return None
    try:
        from openai import OpenAI

        client = OpenAI(
            api_key=os.getenv("OPENAI_API_KEY"),
            base_url=os.getenv("OPENAI_BASE_URL") or None,
        )
        resp = client.chat.completions.create(
            model=os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
            temperature=0.1,
            response_format={"type": "json_object"},
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": (
                        f"Language: {LANGUAGES.get(language, language)}\n"
                        f"Complaint (English): {english or original}\n"
                        f"Original transcript: {original}"
                    ),
                },
            ],
        )
        raw = resp.choices[0].message.content or "{}"
        import json as _json

        data = _json.loads(raw)
        category = data.get("category") if data.get("category") in CATEGORIES else "other"
        level = max(1, min(4, int(data.get("urgency", 2))))
        feeling = data.get("sentiment") if data.get("sentiment") in SENTIMENTS else "neutral"
        queue = routing.route_to_queue(category, data.get("queue"))
        confidence = max(0.0, min(1.0, float(data.get("confidence", 0.5))))
        return {
            "category": category,
            "urgency": level,
            "sentiment": feeling,
            "queue": queue,
            "confidence": round(confidence, 2),
            "needs_human_review": bool(data.get("needs_human_review", confidence < 0.6 or level == 4)),
            "summary": str(data.get("summary", ""))[:160],
            "analyzed_by": os.getenv("OPENAI_MODEL", "gpt-4o-mini"),
        }
    except Exception:
        return None


def analyze(text: str, language: str = "kn") -> dict[str, Any]:
    """The one function routes call. Always returns a complete, valid verdict."""
    english = translation.to_english(text, language)

    result = llm_triage(text, english["text"], language)
    if result is None:
        result = heuristic_analyze(text, english["text"], language)
        result["analyzed_by"] = "heuristic"
    if language not in LANGUAGES:
        result["needs_human_review"] = True

    # translation is reported, never stored on the ticket
    result["translated_text"] = english["text"]
    result["translated_by"] = english["provider"]
    if english["provider"] == "none" and english["tried"]:
        result["translation_attempts"] = english["tried"]
    return result
