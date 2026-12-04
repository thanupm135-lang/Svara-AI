"""Transcript translation with a strict primary -> backup -> final-backup chain.

deep-translator talks to Google's public endpoint: no key, no signup, milliseconds,
no model in RAM. That endpoint has NO accounts and NO API keys, so "three accounts"
is not something the library can express. What it *can* do is what a real failover
needs anyway: try one endpoint, and only move on when that one fails.

  slot 1  google      translate.google.com     primary
  slot 2  google_in   translate.google.co.in   backup (separate host, separate bucket)
  slot 3  mymemory    MyMemory free API        final backup (different service, own quota)
  ----    none        original text passes through, marked provider="none"

Order is what you configure, not what you code: TRANSLATE_CHAIN="google,google_in,mymemory".
A slot that returns 429/quota is parked for TRANSLATE_COOLDOWN_S seconds and skipped,
so a dead primary costs one failed call, not one per request.

If you later get real keys (Bhashini, DeepL, Google Cloud), add one function to SLOTS
and put its name in the chain. The routes never learn which provider answered.
"""

from __future__ import annotations

import os
import time
from typing import Any, Callable, Optional

DEFAULT_CHAIN = ("google", "google_in", "mymemory")

# MyMemory wants locale-style codes; Google takes the bare language code.
LOCALES = {"kn": "kn-IN", "hi": "hi-IN", "ta": "ta-IN", "te": "te-IN", "en": "en-GB"}

COOLDOWN_S = int(os.getenv("TRANSLATE_COOLDOWN_S", "300"))
SOFT_COOLDOWN_S = int(os.getenv("TRANSLATE_SOFT_COOLDOWN_S", "60"))

_dead_until: dict[str, float] = {}
_last: dict[str, Any] = {}


class TranslationError(RuntimeError):
    pass


# ------------------------------------------------------------------ providers


def _google(text: str, source: str, target: str, host: str) -> str:
    from deep_translator import GoogleTranslator  # imported lazily: never break the API

    translator = GoogleTranslator(source=source, target=target)
    translator._base_url = f"https://{host}/m"  # same API, alternate host/quota bucket
    return (translator.translate(text) or "").strip()


def _mymemory(text: str, source: str, target: str) -> str:
    from deep_translator import MyMemoryTranslator

    translator = MyMemoryTranslator(
        source=LOCALES.get(source, source),
        target=LOCALES.get(target, "en-GB"),
    )
    return (translator.translate(text) or "").strip()


SLOTS: dict[str, Callable[[str, str, str], str]] = {
    "google": lambda text, source, target: _google(text, source, target, "translate.google.com"),
    "google_in": lambda text, source, target: _google(text, source, target, "translate.google.co.in"),
    "mymemory": _mymemory,
}


# --------------------------------------------------------------------- chain


def _park(slot: str, exc: Exception) -> None:
    """Quota/429 -> long cooldown. Anything else -> short cooldown."""
    name = f"{type(exc).__name__} {exc}"
    hard = "TooManyRequests" in name or "429" in name or "quota" in name.lower()
    _dead_until[slot] = time.time() + (COOLDOWN_S if hard else SOFT_COOLDOWN_S)


def _chain() -> tuple[str, ...]:
    raw = os.getenv("TRANSLATE_CHAIN") or ",".join(DEFAULT_CHAIN)
    return tuple(part.strip() for part in raw.split(",") if part.strip())


def translate(
    text: str,
    source: str,
    target: str = "en",
    chain: Optional[tuple[str, ...]] = None,
) -> dict[str, Any]:
    """Try each slot in order. Move to the next ONLY on failure or empty output."""
    clean = (text or "").strip()
    if not clean or source == target:
        return {"text": clean, "provider": "none", "tried": []}

    order = tuple(chain) if chain is not None else _chain()
    tried: list[dict[str, Any]] = []

    for slot in order:
        fn = SLOTS.get(slot)
        if fn is None:
            tried.append({"slot": slot, "error": "unknown slot"})
            continue
        wait = _dead_until.get(slot, 0.0) - time.time()
        if wait > 0:
            tried.append({"slot": slot, "skipped": f"cooling down {int(wait)}s"})
            continue
        try:
            out = fn(clean, source, target)
        except Exception as exc:  # network, 429, bad pair, anything
            _park(slot, exc)
            tried.append({"slot": slot, "error": f"{type(exc).__name__}: {str(exc)[:120]}"})
            continue
        if not out:
            tried.append({"slot": slot, "error": "empty result"})
            continue
        _dead_until.pop(slot, None)
        result = {"text": out, "provider": slot, "tried": tried}
        _last.update(result)
        return result

    # every slot failed: hand back the original so the demo keeps working
    result = {"text": clean, "provider": "none", "tried": tried}
    _last.update(result)
    return result


def to_english(text: str, language: str) -> dict[str, Any]:
    """Everything the rest of the app calls. Never raises."""
    if language == "en":
        return {"text": (text or "").strip(), "provider": "none", "tried": []}
    return translate(text, source=language, target="en")


def slot_status() -> dict[str, Any]:
    """For /health: which slots are parking and why."""
    out = {}
    for slot in SLOTS:
        wait = _dead_until.get(slot, 0.0) - time.time()
        out[slot] = {"ready": wait <= 0, "cooling_down_s": max(0, int(wait))}
    out["chain"] = list(_chain())
    out["last"] = {"provider": _last.get("provider"), "tried": _last.get("tried", [])}
    return out
