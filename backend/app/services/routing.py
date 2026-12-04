"""Category -> department queue. One table, imported everywhere, never duplicated."""

from __future__ import annotations

from app.models.department import CATEGORY_TO_QUEUE, DEPARTMENTS, QUEUES


def route_to_queue(category: str, given: str | None = None) -> str:
    if given in QUEUES:
        return given
    return CATEGORY_TO_QUEUE.get(category, "general")


def department(queue: str) -> dict:
    return DEPARTMENTS.get(queue, DEPARTMENTS["general"])
