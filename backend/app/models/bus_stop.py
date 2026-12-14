from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    BigInteger, String, Numeric,
    Boolean, TIMESTAMP, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class BusStop(Base):
    __tablename__ = "bus_stops"

    stop_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    stop_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    latitude: Mapped[float] = mapped_column(
        Numeric(10, 7), nullable=False
    )

    longitude: Mapped[float] = mapped_column(
        Numeric(10, 7), nullable=False
    )

    address: Mapped[str | None] = mapped_column(
        String(255)
    )

    is_active: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("1")
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )


