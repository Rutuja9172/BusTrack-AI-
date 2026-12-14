
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class RouteCreate(BaseModel):
    operator_id: int
    route_name: str = Field(min_length=2, max_length=150)
    route_code: str = Field(min_length=1, max_length=30)
    origin_name: str = Field(min_length=2, max_length=150)
    destination_name: str = Field(min_length=2, max_length=150)
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    distance_km: Optional[float] = Field(default=None, ge=0)
    is_active: bool = True


class RouteUpdate(BaseModel):
    operator_id: Optional[int] = None
    route_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    route_code: Optional[str] = Field(default=None, min_length=1, max_length=30)
    origin_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    destination_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    estimated_duration_minutes: Optional[int] = Field(default=None, ge=0)
    distance_km: Optional[float] = Field(default=None, ge=0)
    is_active: Optional[bool] = None


class RouteResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    route_id: int
    operator_id: int
    route_name: str
    route_code: str
    origin_name: str
    destination_name: str
    estimated_duration_minutes: Optional[int]
    distance_km: Optional[float]
    is_active: bool
