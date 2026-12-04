"""Request bodies for complaint intake."""

from __future__ import annotations

from typing import Optional

from pydantic import BaseModel, Field


class AnalyzeIn(BaseModel):
    transcript: str = Field(min_length=1)
    language: Optional[str] = None
