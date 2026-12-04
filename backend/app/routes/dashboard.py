"""Dashboard: emerging spikes clustered by (queue, ward) against a baseline."""

from __future__ import annotations

import uuid
from collections import Counter
from datetime import datetime, timedelta
from typing import Any

from fastapi import APIRouter

from app.database import db
from app.utils.helpers import IST

router = APIRouter(prefix="/api", tags=["dashboard"])


@router.get("/spikes", summary="6. emerging clusters")
def spikes(window_hours: int = 24, min_count: int = 3) -> dict[str, Any]:
    cutoff = datetime.now(IST) - timedelta(hours=max(1, window_hours))
    recent = [t for t in db.all() if datetime.fromisoformat(t["created_at"]) >= cutoff]

    clusters: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for t in recent:
        clusters.setdefault((t["queue"], t["ward"] or "unassigned"), []).append(t)

    baseline = max(0.5, min_count / 2)
    out = []
    for (queue, ward), group in clusters.items():
        count = len(group)
        if count < min_count:
            continue
        score = round(count / baseline, 2)
        severity = "critical" if score >= 3 else "elevated" if score >= 2 else "watch"
        out.append(
            {
                "spike_id": "SPK-" + uuid.uuid5(uuid.NAMESPACE_URL, f"{queue}:{ward}").hex[:6].upper(),
                "queue": queue,
                "ward": ward,
                "count": count,
                "baseline": baseline,
                "z_score": score,
                "severity": severity,
                "window_hours": window_hours,
                "top_category": Counter(t["category"] for t in group).most_common(1)[0][0],
                "ticket_ids": [t["id"] for t in group],
                "first_seen": min(t["created_at"] for t in group),
                "last_seen": max(t["created_at"] for t in group),
                "headline": f"{count} {queue.upper()} complaints in {ward} in {window_hours}h",
            }
        )
    out.sort(key=lambda s: (-s["count"], s["ward"]))
    return {"count": len(out), "window_hours": window_hours, "spikes": out}
