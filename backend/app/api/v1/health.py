from fastapi import APIRouter
from sqlalchemy import text

from app.core.database import engine
from app.services.model_loader import registry

router = APIRouter(tags=["Health"])


@router.get("/health")
def health_check():
    db_status = "ok"
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
    except Exception as exc:
        db_status = f"error: {type(exc).__name__}"

    return {
        "status": "ok" if db_status == "ok" else "degraded",
        "database": db_status,
        "loaded_models": sorted(registry.artifacts.keys()),
    }