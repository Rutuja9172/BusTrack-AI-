
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


TripStatus = Literal[
    "SCHEDULED",
    "IN_PROGRESS",
    "COMPLETED",
    "CANCELLED"
]


class TripCreate(BaseModel):
    bus_id: int
    driver_id: int
    route_id: int
    scheduled_start: Optional[datetime] = None


class TripUpdate(BaseModel):
    bus_id: Optional[int] = None
    driver_id: Optional[int] = None
    route_id: Optional[int] = None
    scheduled_start: Optional[datetime] = None
    actual_start: Optional[datetime] = None
    actual_end: Optional[datetime] = None
    status: Optional[TripStatus] = None


class TripResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    trip_id: int
    bus_id: int
    driver_id: int
    route_id: int
    scheduled_start: Optional[datetime]
    actual_start: Optional[datetime]
    actual_end: Optional[datetime]
    status: TripStatus
