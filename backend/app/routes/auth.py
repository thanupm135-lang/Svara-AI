"""Auth placeholder.

Deliberately empty: the demo runs without accounts so the same URLs work from any
teammate's laptop. When you add real auth, put it here and mount this router in main.py;
until then nothing is registered and no endpoint changes.
"""

from __future__ import annotations

from fastapi import APIRouter

router = APIRouter(prefix="/api/auth", tags=["auth"])
