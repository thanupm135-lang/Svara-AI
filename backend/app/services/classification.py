"""Triage: translate the transcript to English, then let the LLM (or keywords) decide.

Pipeline for one complaint:
    speak(kn/hi/ta/te/ml) -> translate to English -> category + urgency + sentiment
                                                   -> queue -> confidence -> review flag

Translation is a service call, not a ticket field: the frozen ticket shape is untouched.
"""

from __future__ import annotations

import os
from typing import Any, Optional

from app.models.department import CATEGORIES, CATEGORY_TO_QUEUE, SENTIMENTS
from app.services import routing, sentiment, translation, urgency
from app.utils.helpers import LANGUAGES

# Expanded Multilingual cues for offline / fallback heuristic classification
HEURISTIC = {
    "water": [
        # Kannada & Hindi (stems: ನೀರ matches ನೀರು/ನೀರಿನ/ನೀರಿಗೆ, पान matches पानी)
        "ನೀರ", "पान", "paani", "neeru", "ಕುಡಿಯುವ", "ಪೈಪ", "पाइप", "रिसाव",
        # Tamil
        "நீர்", "தண்ணீர்", "குடிநீர்", "குழாய்",
        # Telugu
        "నీరు", "మంచి నీళ్లు", "నల్లా",
        # Malayalam
        "വെള്ളം", "കുടിവെള്ളം", "പൈപ്പ്", "ചോർച്ച",
        # English
        "water", "pipe", "leak", "tap", "bwssb",
    ],
    "roads": [
        # Kannada & Hindi
        "ರಸ್ತ", "सड़क", "rasta", "ಗುಂಡ", "गड्ढ",
        # Tamil
        "சாலை", "தெரு", "குழி",
        # Telugu
        "రోడ్డు", "వీధి", "గుంత",
        # Malayalam
        "റോഡ്", "തെരുവ്", "കുഴി",
        # English
        "road", "pothole", "street", "footpath", "tar",
    ],
    "electricity": [
        # Kannada & Hindi
        "ವಿದ್ಯುತ", "बिजल", "vidyut", "bijli", "ದೀಪ", "बत्ती", "ಕರೆಂಟ",
        # Tamil
        "மின்சார", "கரண்ட்", "விளக்கு",
        # Telugu
        "విద్యుత", "కరెంట", "దీపం",
        # Malayalam
        "വൈദ്യുതി", "കറന്റ്", "വിളക്ക്", "ട്രാൻസ്ഫോർമർ",
        # English
        "power", "light", "street light", "streetlight", "street lamp",
        "transformer", "bescom", "voltage",
    ],
    "sanitation": [
        # Kannada & Hindi
        "ಕಸ", "कचर", "kachra", "ಶೌಚಾಲಯ", "toilet",
        # Tamil
        "குப்பை", "கழிவு", "சுகாதாரம்",
        # Telugu
        "చెత్త", "మురుగు", "మరుగుదొడ్డి",
        # Malayalam
        "മാലിന്യം", "ചെത്ത", "ടോയ്‌ലറ്റ്", "ഡ്രെയിനേജ്",
        # English
        "garbage", "toilet", "trash", "drainage", "sewage", "cleanliness",
    ],
    "health": [
        # Kannada & Hindi
        "ಆಸ್ಪತ್ರೆ", "अस्पताल", "aspatal", "ಜ್ವರ", "बुखार", "ಔಷಧ",
        # Tamil
        "மருத்துவமனை", "டாக்டர்", "காய்ச்சல்", "மருந்து",
        # Telugu
        "ఆసుపత్రి", "వైద్యుడు", "జ్వరం", "మందులు",
        # Malayalam
        "ആശുപത്രി", "ഡോക്ടർ", "പനി", "മരുന്ന്",
        # English
        "hospital", "doctor", "medicine", "fever", "clinic", "health",
    ],
    "education": [
        # Kannada & Hindi
        "ಶಾಲೆ", "स्कूल", "school", "ಶಿಕ್ಷಕ", "परीक्षा", "ಪರೀಕ್ಷ",
        # Tamil
        "பள்ளி", "ஆசிரியர்", "தேர்வு", "ஹால் டிக்கெட்",
        # Telugu
        "పాఠశాల", "టీచర్", "పరీక్ష", "హాల్ టికెట్",
        # Malayalam
        "സ്കൂൾ", "അധ്യാപകൻ", "പരീക്ഷ", "ഹാൾ ടിക്കറ്റ്",
        # English
        "school", "teacher", "exam", "hall ticket", "marks", "scholarship",
    ],
}


# When two categories tie on keyword hits, the one that must act first wins:
# "garbage not collected near the school" is sanitation, not education, and
# "street light not working on our street" is electricity, not roads.
TIE_ORDER = ("health", "electricity", "water", "sanitation", "roads", "education")


def _score(text: str) -> dict[str, int]:
    """One point per distinct keyword found (the lists intentionally repeat
    words across language blocks, so they must be de-duplicated first)."""
    low = (text or "").lower()
    return {
        cat: sum(1 for w in {word.lower() for word in words} if w in low)
        for cat, words in HEURISTIC.items()
    }


def _pick_category(hits: dict[str, int]) -> str:
    best = max(hits.values())
    if best <= 0:
        return "other"
    winners = [cat for cat, score in hits.items() if score == best]
    return min(
        winners,
        key=lambda cat: TIE_ORDER.index(cat) if cat in TIE_ORDER else len(TIE_ORDER),
    )


def heuristic_analyze(original: str, english: str = "", language: str = "kn") -> dict[str, Any]:
    """Keyword triage over both the original transcript and its English translation."""
    hits_original = _score(original)
    hits_english = _score(english)
    hits = {cat: hits_original[cat] + hits_english[cat] for cat in HEURISTIC}
    best = max(hits.values())
    category = _pick_category(hits)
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
    """Returns None when there is no key or no network, so the caller falls back to heuristic."""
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
    """The main entrypoint for ticket triage. Always returns a complete, valid verdict."""
    english = translation.to_english(text, language)

    result = llm_triage(text, english["text"], language)
    if result is None:
        result = heuristic_analyze(text, english["text"], language)
        result["analyzed_by"] = "heuristic"

    # Normalize language code for checking (e.g. 'ml-IN' -> 'ml')
    base_lang = language.split("-")[0].lower()
    if base_lang not in LANGUAGES and language not in LANGUAGES:
        result["needs_human_review"] = True

    # Translation status reporting (not persisted to DB model)
    result["translated_text"] = english["text"]
    result["translated_by"] = english["provider"]
    if english["provider"] == "none" and english.get("tried"):
        result["translation_attempts"] = english["tried"]
    return result