
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field


class DriverCreate(BaseModel):
    user_id: int
    operator_id: int
    license_number: str = Field(min_length=5, max_length=50)


class DriverUpdate(BaseModel):
    operator_id: Optional[int] = None
    license_number: Optional[str] = Field(
        default=None,
        min_length=5,
        max_length=50,
    )
    employment_status: Optional[Literal["ACTIVE", "INACTIVE"]] = None


class DriverResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    driver_id: int
    user_id: int
    operator_id: int
    license_number: str
    employment_status: Literal["ACTIVE", "INACTIVE"]
