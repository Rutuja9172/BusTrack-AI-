from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    BigInteger, String, Text, Boolean,
    ForeignKey, TIMESTAMP, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class Notification(Base):
    __tablename__ = "notifications"

    notification_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    user_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("users.user_id"),
        nullable=False
    )

    trip_id: Mapped[int | None] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("trips.trip_id")
    )

    title: Mapped[str] = mapped_column(
        String(150), nullable=False
    )

    message: Mapped[str] = mapped_column(
        Text, nullable=False
    )

    notification_type: Mapped[str | None] = mapped_column(
        String(50)
    )

    is_read: Mapped[bool] = mapped_column(
        Boolean,
        nullable=False,
        server_default=text("0")
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )


