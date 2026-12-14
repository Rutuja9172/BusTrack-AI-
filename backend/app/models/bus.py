from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    String,
    ForeignKey,
    Enum,
    TIMESTAMP,
    text,
)
from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Bus(Base):
    __tablename__ = "buses"

    bus_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True,
    )

    operator_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("operators.operator_id"),
        nullable=False,
    )

    registration_number: Mapped[str] = mapped_column(
        String(30),
        unique=True,
        nullable=False,
    )

    bus_number: Mapped[str] = mapped_column(
        String(30),
        nullable=False,
    )

    bus_type: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    capacity: Mapped[int | None] = mapped_column(
    INTEGER(unsigned=True),
    nullable=True,
)
    status: Mapped[str] = mapped_column(
        Enum("ACTIVE", "INACTIVE", "MAINTENANCE"),
        nullable=False,
        server_default=text("'ACTIVE'"),
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP"),
    )


