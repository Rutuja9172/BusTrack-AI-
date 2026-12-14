
from pydantic import BaseModel, Field


class ETAPredictionRequest(BaseModel):
    distance_km: float = Field(ge=0)
    speed_kmh: float = Field(gt=0)
    hour: int = Field(ge=0, le=23)
    day_of_week: int = Field(ge=0, le=6)
    traffic_factor: float = Field(gt=0, le=3)


class ETAPredictionResponse(BaseModel):
    estimated_travel_time_minutes: float
    unit: str = "minutes"
    model: str = "Random Forest Regression"
