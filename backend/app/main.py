from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import auth, chat, family, health, history, i18n, predict
from app.core.config import ALLOWED_ORIGINS
from app.core.database import Base, engine, ensure_schema_migrations
from app.models import family_member as _family_models  # noqa: F401
from app.models import prediction as _prediction_models  # noqa: F401
from app.models import report_analysis as _report_models  # noqa: F401
from app.models import ui_translation as _i18n_models  # noqa: F401
from app.models import user as _user_models  # noqa: F401
from app.services.model_loader import registry


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    ensure_schema_migrations()
    registry.load_all()
    yield


app = FastAPI(
    title="Explainable Multi-Disease Clinical Risk API",
    version="2.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router, prefix="/api/v1")
app.include_router(auth.router, prefix="/api/v1")
app.include_router(family.router, prefix="/api/v1")
app.include_router(i18n.router, prefix="/api/v1")
app.include_router(predict.router, prefix="/api/v1")
app.include_router(history.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")


@app.get("/")
def root():
    return {"message": "Clinical Risk AI API is running", "version": "2.0.0", "docs": "/docs"}
