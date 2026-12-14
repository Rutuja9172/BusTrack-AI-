from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    BigInteger, String, Integer, Numeric,
    Boolean, ForeignKey, TIMESTAMP, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Route(Base):
    __tablename__ = "routes"

    route_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    operator_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("operators.operator_id"),
        nullable=False
    )

    route_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    route_code: Mapped[str] = mapped_column(
        String(30), nullable=False
    )

    origin_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    destination_name: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    estimated_duration_minutes: Mapped[int | None] = mapped_column(
        INTEGER(unsigned=True)
    )

    distance_km: Mapped[float | None] = mapped_column(
        Numeric(8, 2)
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



