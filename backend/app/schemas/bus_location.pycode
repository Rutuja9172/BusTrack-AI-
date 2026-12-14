
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class BusLocationCreate(BaseModel):
    bus_id: int
    trip_id: Optional[int] = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    speed_kmh: Optional[float] = Field(default=None, ge=0, le=200)
    recorded_at: datetime
    source: Literal["LIVE_GPS", "DEMO_GPS"] = "LIVE_GPS"


class BusLocationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    location_id: int
    bus_id: int
    trip_id: Optional[int]
    latitude: float
    longitude: float
    speed_kmh: Optional[float]
    recorded_at: datetime
    source: Literal["LIVE_GPS", "DEMO_GPS"]
