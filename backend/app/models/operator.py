from sqlalchemy.dialects.mysql import BIGINT
from sqlalchemy import (
    BigInteger,
    String,
    Boolean,
    TIMESTAMP,
    text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Operator(Base):

    __tablename__ = "operators"

    operator_id: Mapped[int] = mapped_column(
    BIGINT(unsigned=True),
    primary_key=True,
    autoincrement=True
)

    operator_name: Mapped[str] = mapped_column(
        String(150),
        nullable=False
    )

    contact_email: Mapped[str | None] = mapped_column(
        String(150),
        nullable=True
    )

    contact_phone: Mapped[str | None] = mapped_column(
        String(20),
        nullable=True
    )

    address: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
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


