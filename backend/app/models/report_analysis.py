from datetime import datetime, timezone

from sqlalchemy import DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ReportAnalysis(Base):
    __tablename__ = "report_analyses"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    family_member_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("family_members.id", ondelete="SET NULL"), index=True, nullable=True
    )
    file_name: Mapped[str | None] = mapped_column(String(255), nullable=True)
    user_message: Mapped[str] = mapped_column(Text, nullable=False, default="")
    model_used: Mapped[str] = mapped_column(String(64), nullable=False, default="none")
    urgency_level: Mapped[str] = mapped_column(String(24), nullable=False, default="routine")
    headline: Mapped[str] = mapped_column(String(300), nullable=False, default="")
    extracted_symptoms: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    report_findings: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    clinical_report: Mapped[dict] = mapped_column(JSON, nullable=False, default=dict)
    ml_assessments: Mapped[list] = mapped_column(JSON, nullable=False, default=list)
    reply: Mapped[str] = mapped_column(Text, nullable=False, default="")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
