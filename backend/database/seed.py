"""Idempotent database seeding for SVARA-AI departments."""

from typing import List, Tuple

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database.session import get_session_factory
from app.models.department import Department

DEFAULT_DEPARTMENTS: List[Tuple[str, str]] = [
    (
        "Examination Department",
        "Handles hall tickets, admit cards, exam schedules, results, revaluation, and mark sheets.",
    ),
    (
        "Accounts Department",
        "Handles fee payments, receipts, refunds, portal payment reconciliation, and challans.",
    ),
    (
        "Technical Support Department",
        "Handles portal login issues, password resets, OTP failures, server errors, and Wi-Fi/LMS access.",
    ),
    (
        "Scholarship Department",
        "Handles merit and government scholarships, stipends, renewal verification, and disbursements.",
    ),
    (
        "Transport Department",
        "Handles bus passes, route schedules, shuttle delays, driver/safety concerns, and transit passes.",
    ),
    (
        "General Administration Department",
        "Handles ID cards, certificates, campus facilities, hostels, and general administrative requests.",
    ),
]


def seed_departments(db: Session) -> int:
    """Insert default departments if not already present. Returns count added."""
    existing_names = set(db.scalars(select(Department.name)).all())
    added = 0
    for name, description in DEFAULT_DEPARTMENTS:
        if name not in existing_names:
            db.add(Department(name=name, description=description, is_active=True))
            added += 1
    if added > 0:
        db.commit()
    return added


def main() -> None:
    """CLI entrypoint to seed departments safely."""
    factory = get_session_factory()
    if factory is None:
        raise SystemExit(
            "DATABASE_URL is not configured in backend/.env. Cannot seed departments."
        )
    with factory() as db:
        added = seed_departments(db)
        print(f"Department seeding complete. Newly added: {added}")


if __name__ == "__main__":
    main()
