
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class BusStopCreate(BaseModel):
    stop_name: str = Field(min_length=2, max_length=150)
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)
    address: Optional[str] = Field(default=None, max_length=255)
    is_active: bool = True


class BusStopUpdate(BaseModel):
    stop_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    latitude: Optional[float] = Field(default=None, ge=-90, le=90)
    longitude: Optional[float] = Field(default=None, ge=-180, le=180)
    address: Optional[str] = Field(default=None, max_length=255)
    is_active: Optional[bool] = None


class BusStopResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    stop_id: int
    stop_name: str
    latitude: float
    longitude: float
    address: Optional[str]
    is_active: bool
