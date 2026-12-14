from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    BigInteger, Integer, Numeric, ForeignKey
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class RouteStop(Base):
    __tablename__ = "route_stops"

    route_stop_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    route_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("routes.route_id"),
        nullable=False
    )

    stop_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("bus_stops.stop_id"),
        nullable=False
    )

    stop_sequence: Mapped[int] = mapped_column(
        INTEGER(unsigned=True),
        nullable=False
    )

    distance_from_origin_km: Mapped[float | None] = mapped_column(
        Numeric(8, 2)
    )

    scheduled_minutes_from_origin: Mapped[int | None] = mapped_column(
        INTEGER(unsigned=True)
    )


