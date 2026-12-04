"""Minimal user schema. Auth is not wired yet, so this only describes shape."""

from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel


class UserOut(BaseModel):
    id: str
    name: Optional[str] = None
    role: Literal["citizen", "operator", "admin"] = "citizen"
    queue: Optional[str] = None
