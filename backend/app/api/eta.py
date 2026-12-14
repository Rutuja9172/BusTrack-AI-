
from fastapi import APIRouter, HTTPException

from app.ml.eta_model import eta_estimator
from app.schemas.eta import (
    ETAPredictionRequest,
    ETAPredictionResponse
)


router = APIRouter(
    prefix="/api/eta",
    tags=["AI ETA Prediction"]
)


@router.post(
    "/predict",
    response_model=ETAPredictionResponse
)
def predict_eta(data: ETAPredictionRequest):

    if not eta_estimator.is_trained:
        raise HTTPException(
            status_code=503,
            detail="ETA model is not trained yet. "
                   "Add verified historical journey data "
                   "and train the model first."
        )

    try:
        prediction = eta_estimator.predict(
            distance_km=data.distance_km,
            speed_kmh=data.speed_kmh,
            hour=data.hour,
            day_of_week=data.day_of_week,
            traffic_factor=data.traffic_factor
        )

        return {
            "estimated_travel_time_minutes": prediction
        }

    except (ValueError, RuntimeError) as error:
        raise HTTPException(
            status_code=400,
            detail=str(error)
        )
