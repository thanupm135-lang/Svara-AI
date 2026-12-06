"""Helper script to ensure the target PostgreSQL database exists before Alembic migrations."""

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.config import get_settings
from app.database.session import check_db_connection


def ensure_database_exists() -> None:
    """Create the configured PostgreSQL database if it does not yet exist."""
    settings = get_settings()
    if not settings.is_database_configured:
        raise SystemExit(
            "backend/.env is not configured with real PostgreSQL credentials."
        )

    url = make_url(settings.database_url)
    db_name = url.database
    if not db_name:
        raise SystemExit("DATABASE_URL must include a database name.")

    maintenance_url = url.set(database="postgres")
    engine = create_engine(maintenance_url, isolation_level="AUTOCOMMIT")
    try:
        with engine.connect() as conn:
            exists = conn.execute(
                text("SELECT 1 FROM pg_database WHERE datname = :name"),
                {"name": db_name},
            ).scalar()
            if not exists:
                safe_name = db_name.replace('"', '""')
                conn.execute(text(f'CREATE DATABASE "{safe_name}"'))
                print(f"Created PostgreSQL database '{db_name}'.")
            else:
                print(f"PostgreSQL database '{db_name}' already exists.")
    finally:
        engine.dispose()

    ok, msg = check_db_connection()
    print(f"Connection check: {ok} - {msg}")
    if not ok:
        raise SystemExit(1)


if __name__ == "__main__":
    ensure_database_exists()
