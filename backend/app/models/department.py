"""Departments and the vocabulary the whole backend is allowed to speak."""

from __future__ import annotations

CATEGORIES: tuple[str, ...] = (
    "water",
    "roads",
    "electricity",
    "sanitation",
    "health",
    "education",
    "other",
)
QUEUES: tuple[str, ...] = ("bwssb", "pwd", "bescom", "health", "education", "general")
SENTIMENTS: tuple[str, ...] = ("neutral", "frustrated", "angry", "worried", "grateful")

CATEGORY_TO_QUEUE = {
    "water": "bwssb",
    "roads": "pwd",
    "electricity": "bescom",
    "sanitation": "pwd",
    "health": "health",
    "education": "education",
    "other": "general",
}

DEPARTMENTS = {
    "bwssb": {"name": "BWSSB - Water Supply & Sewerage", "sla_hours": 24},
    "pwd": {"name": "PWD - Roads, Footpaths & Sanitation", "sla_hours": 48},
    "bescom": {"name": "BESCOM - Power & Streetlights", "sla_hours": 12},
    "health": {"name": "Health Department", "sla_hours": 6},
    "education": {"name": "Education Department", "sla_hours": 72},
    "general": {"name": "General Grievance Cell", "sla_hours": 96},
}
