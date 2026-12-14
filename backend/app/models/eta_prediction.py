from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from datetime import datetime

from sqlalchemy import (
    BigInteger, String, Integer,
    ForeignKey, DateTime, Enum, TIMESTAMP, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class ETAPrediction(Base):
    __tablename__ = "eta_predictions"

    prediction_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    trip_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("trips.trip_id"),
        nullable=False
    )

    bus_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("buses.bus_id"),
        nullable=False
    )

    target_stop_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("bus_stops.stop_id"),
        nullable=False
    )

    predicted_arrival_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False
    )

    predicted_minutes: Mapped[int | None] = mapped_column(
        INTEGER(unsigned=True)
    )

    prediction_source: Mapped[str] = mapped_column(
        Enum("ML_MODEL", "BASELINE", "DEMO"),
        nullable=False,
        server_default=text("'BASELINE'")
    )

    model_version: Mapped[str | None] = mapped_column(
        String(50)
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )


