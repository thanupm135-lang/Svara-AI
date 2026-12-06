"""Database session management and ORM base."""

from typing import Generator, Optional, Tuple

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings


class Base(DeclarativeBase):
    """Base declarative class for all SQLAlchemy models."""


_engine: Optional[Engine] = None
_SessionLocal: Optional[sessionmaker[Session]] = None
_cached_url: Optional[str] = None


def get_engine() -> Optional[Engine]:
    """Create or return SQLAlchemy engine if DATABASE_URL is configured."""
    global _engine, _SessionLocal, _cached_url
    settings = get_settings()
    if not settings.is_database_configured:
        return None

    if _engine is None or _cached_url != settings.database_url:
        _engine = create_engine(
            settings.database_url,
            pool_pre_ping=True,
            future=True,
        )
        _SessionLocal = sessionmaker(
            bind=_engine,
            autocommit=False,
            autoflush=False,
            expire_on_commit=False,
        )
        _cached_url = settings.database_url
    return _engine


def get_session_factory() -> Optional[sessionmaker[Session]]:
    """Return configured sessionmaker or None if database is not configured."""
    get_engine()
    return _SessionLocal


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a SQLAlchemy database session."""
    factory = get_session_factory()
    if factory is None:
        raise RuntimeError(
            "PostgreSQL DATABASE_URL is not configured. Please create backend/.env with valid credentials."
        )
    db = factory()
    try:
        yield db
    finally:
        db.close()


def check_db_connection() -> Tuple[bool, str]:
    """Check PostgreSQL connectivity without exposing credentials."""
    settings = get_settings()
    if not settings.is_database_configured:
        return (
            False,
            "DATABASE_URL is not configured in backend/.env (or still uses placeholder YOUR_PASSWORD).",
        )
    engine = get_engine()
    if engine is None:
        return False, "Database engine could not be initialized."
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, "Connected to PostgreSQL database."
    except Exception as exc:
        return False, f"PostgreSQL connection failed: {type(exc).__name__}"
