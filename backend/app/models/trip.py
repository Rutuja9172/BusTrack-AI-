from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from datetime import datetime

from sqlalchemy import (
    BigInteger, ForeignKey, DateTime, Enum, TIMESTAMP, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Trip(Base):
    __tablename__ = "trips"

    trip_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    bus_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("buses.bus_id"),
        nullable=False
    )

    driver_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("drivers.driver_id"),
        nullable=False
    )

    route_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("routes.route_id"),
        nullable=False
    )

    scheduled_start: Mapped[datetime | None] = mapped_column(
        DateTime
    )

    actual_start: Mapped[datetime | None] = mapped_column(
        DateTime
    )

    actual_end: Mapped[datetime | None] = mapped_column(
        DateTime
    )

    status: Mapped[str] = mapped_column(
        Enum(
            "SCHEDULED",
            "IN_PROGRESS",
            "COMPLETED",
            "CANCELLED"
        ),
        nullable=False,
        server_default=text("'SCHEDULED'")
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )


