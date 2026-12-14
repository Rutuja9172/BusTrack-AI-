
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class RouteStopCreate(BaseModel):
    route_id: int
    stop_id: int
    stop_sequence: int = Field(ge=1)
    distance_from_origin_km: Optional[float] = Field(default=None, ge=0)
    scheduled_minutes_from_origin: Optional[int] = Field(default=None, ge=0)


class RouteStopUpdate(BaseModel):
    route_id: Optional[int] = None
    stop_id: Optional[int] = None
    stop_sequence: Optional[int] = Field(default=None, ge=1)
    distance_from_origin_km: Optional[float] = Field(default=None, ge=0)
    scheduled_minutes_from_origin: Optional[int] = Field(default=None, ge=0)


class RouteStopResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    route_stop_id: int
    route_id: int
    stop_id: int
    stop_sequence: int
    distance_from_origin_km: Optional[float]
    scheduled_minutes_from_origin: Optional[int]
