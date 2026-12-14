from sqlalchemy.dialects.mysql import BIGINT, INTEGER
from sqlalchemy import (
    BigInteger, ForeignKey, TIMESTAMP, text
)
from sqlalchemy.orm import Mapped, mapped_column

from app.database.base import Base


class FavouriteRoute(Base):
    __tablename__ = "favourite_routes"

    favourite_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        primary_key=True,
        autoincrement=True
    )

    user_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("users.user_id"),
        nullable=False
    )

    route_id: Mapped[int] = mapped_column(
        BIGINT(unsigned=True),
        ForeignKey("routes.route_id"),
        nullable=False
    )

    created_at = mapped_column(
        TIMESTAMP,
        server_default=text("CURRENT_TIMESTAMP")
    )


