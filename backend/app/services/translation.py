"""Transcript translation with strict Google -> Google_IN -> MyMemory fallback chain."""

from __future__ import annotations

import os
import time
import urllib.parse
import urllib.request
import json
from typing import Any, Callable, Optional

DEFAULT_CHAIN = ("google_direct", "google", "google_in", "mymemory")

LOCALES = {
    "kn": "kn-IN",
    "hi": "hi-IN",
    "ta": "ta-IN",
    "te": "te-IN",
    "ml": "ml-IN",
    "en": "en-GB",
}

_dead_until: dict[str, float] = {}
_last: dict[str, Any] = {}


def _google_direct(text: str, source: str, target: str) -> str:
    """Direct HTTP fetch to Google Translate single-t endpoint (No SSL/library wrapper locks)."""
    clean_src = source.split("-")[0].lower()
    clean_tgt = target.split("-")[0].lower()
    
    url = (
        "https://translate.googleapis.com/translate_a/single?"
        f"client=gtx&sl={clean_src}&tl={clean_tgt}&dt=t&q=" + urllib.parse.quote(text)
    )
    req = urllib.request.Request(
        url, 
        headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"}
    )
    with urllib.request.urlopen(req, timeout=8) as response:
        data = json.loads(response.read().decode("utf-8"))
        if data and isinstance(data, list) and len(data) > 0 and data[0]:
            translated_chunks = [sentence[0] for sentence in data[0] if sentence and sentence[0]]
            return "".join(translated_chunks).strip()
    return ""


def _google_lib(text: str, source: str, target: str, host: str) -> str:
    from deep_translator import GoogleTranslator

    clean_src = source.split("-")[0].lower()
    clean_tgt = target.split("-")[0].lower()

    translator = GoogleTranslator(source=clean_src, target=clean_tgt)
    translator._base_url = f"https://{host}/m"
    return (translator.translate(text) or "").strip()


def _mymemory(text: str, source: str, target: str) -> str:
    from deep_translator import MyMemoryTranslator

    clean_src = source.split("-")[0].lower()
    clean_tgt = target.split("-")[0].lower()

    translator = MyMemoryTranslator(
        source=LOCALES.get(clean_src, clean_src),
        target=LOCALES.get(clean_tgt, "en-GB"),
    )
    return (translator.translate(text) or "").strip()


SLOTS: dict[str, Callable[[str, str, str], str]] = {
    "google_direct": _google_direct,
    "google": lambda text, src, tgt: _google_lib(text, src, tgt, "translate.google.com"),
    "google_in": lambda text, src, tgt: _google_lib(text, src, tgt, "translate.google.co.in"),
    "mymemory": _mymemory,
}


def translate(text: str, source: str, target: str = "en") -> dict[str, Any]:
    clean = (text or "").strip()
    clean_src = (source or "kn").split("-")[0].lower()
    clean_tgt = (target or "en").split("-")[0].lower()

    if not clean or clean_src == clean_tgt:
        return {"text": clean, "provider": "none", "tried": []}

    tried: list[dict[str, Any]] = []

    for slot_name in DEFAULT_CHAIN:
        fn = SLOTS.get(slot_name)
        if not fn:
            continue
        try:
            out = fn(clean, clean_src, clean_tgt)
            if out:
                return {"text": out, "provider": slot_name, "tried": tried}
        except Exception as exc:
            tried.append({"slot": slot_name, "error": str(exc)[:100]})
            continue

    return {"text": clean, "provider": "none", "tried": tried}


def to_english(text: str, language: str) -> dict[str, Any]:
    clean_lang = (language or "kn").split("-")[0].lower()
    if clean_lang == "en":
        return {"text": (text or "").strip(), "provider": "none", "tried": []}
    return translate(text, source=clean_lang, target="en")


def slot_status() -> dict[str, Any]:
    return {"status": "ok", "chain": list(DEFAULT_CHAIN)}