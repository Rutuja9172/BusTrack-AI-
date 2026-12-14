from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    BigInteger,
    String,
    ForeignKey,
    Enum,
    TIMESTAMP,
    text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Driver(Base):

    __tablename__ = "drivers"

    driver_id: Mapped[int] = mapped_column(
       BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    user_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("users.user_id"),
        unique=True,
        nullable=False
    )

    operator_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("operators.operator_id"),
        nullable=False
    )

    license_number: Mapped[str] = mapped_column(
        String(50),
        unique=True,
        nullable=False
    )

    employment_status: Mapped[str] = mapped_column(
        Enum("ACTIVE", "INACTIVE"),
        nullable=False,
        server_default=text("'ACTIVE'")
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )



