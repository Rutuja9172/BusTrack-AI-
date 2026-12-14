from sqlalchemy import (
    Enum,
    ForeignKey,
    Numeric,
    String,
    Float,
    TIMESTAMP,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, INTEGER, DATETIME
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class BusLocation(Base):
    __tablename__ = "bus_locations"

    location_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    bus_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("buses.bus_id"),
        nullable=False
    )

    trip_id: Mapped[int | None] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("trips.trip_id")
    )

    latitude: Mapped[float] = mapped_column(
        Numeric(10, 7), nullable=False
    )

    longitude: Mapped[float] = mapped_column(
        Numeric(10, 7), nullable=False
    )

    speed_kmh: Mapped[float | None] = mapped_column(
        Numeric(7, 2)
    )

    recorded_at: Mapped[DATETIME] = mapped_column(
        DATETIME(fsp=3),
        nullable=False
    )

    source: Mapped[str] = mapped_column(
        Enum("LIVE_GPS", "DEMO_GPS"),
        nullable=False,
        server_default=text("'LIVE_GPS'")
    )


