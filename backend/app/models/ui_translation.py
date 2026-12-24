from datetime import datetime, timezone

from sqlalchemy import DateTime, JSON, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class UiTranslation(Base):
    __tablename__ = "ui_translations"

    lang_code: Mapped[str] = mapped_column(String(32), primary_key=True)
    dict_hash: Mapped[str] = mapped_column(String(64), nullable=False)
    translations: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
