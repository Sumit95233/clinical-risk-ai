from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, sessionmaker

from app.core.config import DATABASE_URL

connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}

engine = create_engine(
    DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
    pool_recycle=300,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def ensure_schema_migrations():
    """Safely adds new nullable columns to existing tables without losing data."""
    inspector = inspect(engine)
    tables = set(inspector.get_table_names())

    if "predictions" in tables:
        columns = {col["name"] for col in inspector.get_columns("predictions")}
        with engine.begin() as conn:
            if "user_id" not in columns:
                conn.execute(text("ALTER TABLE predictions ADD COLUMN user_id INTEGER"))
                conn.execute(
                    text("CREATE INDEX IF NOT EXISTS ix_predictions_user_id ON predictions (user_id)")
                )
            if "family_member_id" not in columns:
                conn.execute(text("ALTER TABLE predictions ADD COLUMN family_member_id INTEGER"))
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_predictions_family_member_id "
                        "ON predictions (family_member_id)"
                    )
                )

    if "report_analyses" in tables:
        columns = {col["name"] for col in inspector.get_columns("report_analyses")}
        if "family_member_id" not in columns:
            with engine.begin() as conn:
                conn.execute(text("ALTER TABLE report_analyses ADD COLUMN family_member_id INTEGER"))
                conn.execute(
                    text(
                        "CREATE INDEX IF NOT EXISTS ix_report_analyses_family_member_id "
                        "ON report_analyses (family_member_id)"
                    )
                )


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
