from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.v1 import chat, health, history, predict
from app.core.config import ALLOWED_ORIGINS
from app.core.database import Base, engine
from app.models import prediction as _prediction_models  # noqa: F401
from app.services.model_loader import registry


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    registry.load_all()
    yield


app = FastAPI(
    title="Explainable Multi-Disease Clinical Risk API",
    version="1.0.0",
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
app.include_router(predict.router, prefix="/api/v1")
app.include_router(history.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")


@app.get("/")
def root():
    return {"message": "Clinical Risk AI API is running", "docs": "/docs"}