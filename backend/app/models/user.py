"""People. Auth is deliberately out of scope for the demo (see routes/auth.py)."""

from __future__ import annotations

from dataclasses import dataclass
from typing import Optional


@dataclass
class Citizen:
    name: Optional[str] = None
    phone: Optional[str] = None
    language: str = "kn"


@dataclass
class Operator:
    """A human reviewer in the correction loop."""

    name: str = "operator"
    queue: Optional[str] = None

    def display(self) -> str:
        return f"{self.name} ({self.queue})" if self.queue else self.name
