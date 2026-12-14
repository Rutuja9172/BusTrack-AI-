
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.bus import Bus
from app.models.trip import Trip
from app.models.bus_location import BusLocation
from app.schemas.bus_location import (
    BusLocationCreate,
    BusLocationResponse,
)
from app.core.websocket_manager import manager


router = APIRouter(
    prefix="/api/bus-locations",
    tags=["Bus GPS Tracking"]
)


# --------------------------------------------------
# 1. SAVE GPS LOCATION AND BROADCAST TO PASSENGERS
# --------------------------------------------------

@router.post(
    "/",
    response_model=BusLocationResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_bus_location(
    location_data: BusLocationCreate,
    db: Session = Depends(get_db)
):
    # Check whether bus exists
    bus = db.query(Bus).filter(
        Bus.bus_id == location_data.bus_id
    ).first()

    if not bus:
        raise HTTPException(
            status_code=404,
            detail="Bus not found"
        )

    # Check trip if trip_id is provided
    if location_data.trip_id is not None:
        trip = db.query(Trip).filter(
            Trip.trip_id == location_data.trip_id,
            Trip.bus_id == location_data.bus_id
        ).first()

        if not trip:
            raise HTTPException(
                status_code=404,
                detail="Trip not found for this bus"
            )

    # Create GPS location record
    new_location = BusLocation(
        bus_id=location_data.bus_id,
        trip_id=location_data.trip_id,
        latitude=location_data.latitude,
        longitude=location_data.longitude,
        speed_kmh=location_data.speed_kmh,
        recorded_at=location_data.recorded_at,
        source=location_data.source
    )

    try:
        db.add(new_location)
        db.commit()
        db.refresh(new_location)

    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to save bus GPS location"
        )

    # Broadcast the new location to connected passengers
    message = {
        "event": "bus_location_updated",
        "location_id": new_location.location_id,
        "bus_id": new_location.bus_id,
        "trip_id": new_location.trip_id,
        "latitude": float(new_location.latitude),
        "longitude": float(new_location.longitude),
        "speed_kmh": (
            float(new_location.speed_kmh)
            if new_location.speed_kmh is not None
            else None
        ),
        "recorded_at": new_location.recorded_at.isoformat(),
        "source": new_location.source
    }

    await manager.broadcast(
        new_location.bus_id,
        message
    )

    return new_location


# --------------------------------------------------
# 2. GET LATEST GPS LOCATION OF A BUS
# --------------------------------------------------

@router.get(
    "/bus/{bus_id}/latest",
    response_model=BusLocationResponse
)
def get_latest_bus_location(
    bus_id: int,
    db: Session = Depends(get_db)
):
    bus = db.query(Bus).filter(
        Bus.bus_id == bus_id
    ).first()

    if not bus:
        raise HTTPException(
            status_code=404,
            detail="Bus not found"
        )

    location = (
        db.query(BusLocation)
        .filter(BusLocation.bus_id == bus_id)
        .order_by(
            BusLocation.recorded_at.desc(),
            BusLocation.location_id.desc()
        )
        .first()
    )

    if not location:
        raise HTTPException(
            status_code=404,
            detail="No GPS location found for this bus"
        )

    return location


# --------------------------------------------------
# 3. GET GPS LOCATION HISTORY OF A BUS
# --------------------------------------------------

@router.get(
    "/bus/{bus_id}/history",
    response_model=list[BusLocationResponse]
)
def get_bus_location_history(
    bus_id: int,
    db: Session = Depends(get_db),
    limit: int = Query(default=50, ge=1, le=500)
):
    bus = db.query(Bus).filter(
        Bus.bus_id == bus_id
    ).first()

    if not bus:
        raise HTTPException(
            status_code=404,
            detail="Bus not found"
        )

    locations = (
        db.query(BusLocation)
        .filter(BusLocation.bus_id == bus_id)
        .order_by(
            BusLocation.recorded_at.desc(),
            BusLocation.location_id.desc()
        )
        .limit(limit)
        .all()
    )

    return locations
