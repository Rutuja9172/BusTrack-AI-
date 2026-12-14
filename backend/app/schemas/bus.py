
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class BusCreate(BaseModel):
    operator_id: int
    registration_number: str = Field(min_length=3, max_length=30)
    bus_number: str = Field(min_length=1, max_length=30)
    bus_type: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1)
    status: Literal["ACTIVE", "INACTIVE", "MAINTENANCE"] = "ACTIVE"


class BusUpdate(BaseModel):
    operator_id: Optional[int] = None
    registration_number: Optional[str] = Field(default=None, min_length=3, max_length=30)
    bus_number: Optional[str] = Field(default=None, min_length=1, max_length=30)
    bus_type: Optional[str] = Field(default=None, max_length=50)
    capacity: Optional[int] = Field(default=None, ge=1)
    status: Optional[Literal["ACTIVE", "INACTIVE", "MAINTENANCE"]] = None


class BusResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    bus_id: int
    operator_id: int
    registration_number: str
    bus_number: str
    bus_type: Optional[str]
    capacity: Optional[int]
    status: str
