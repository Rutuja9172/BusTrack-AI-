
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.session import get_db
from app.models.trip import Trip
from app.models.bus import Bus
from app.models.driver import Driver
from app.models.route import Route
from app.schemas.trip import TripCreate, TripUpdate, TripResponse

router = APIRouter(prefix="/api/trips", tags=["Trips"])


def validate_references(bus_id, driver_id, route_id, db):
    if not db.query(Bus).filter(Bus.bus_id == bus_id).first():
        raise HTTPException(status_code=404, detail="Bus not found")

    if not db.query(Driver).filter(Driver.driver_id == driver_id).first():
        raise HTTPException(status_code=404, detail="Driver not found")

    if not db.query(Route).filter(Route.route_id == route_id).first():
        raise HTTPException(status_code=404, detail="Route not found")


@router.post("/", response_model=TripResponse,
             status_code=status.HTTP_201_CREATED)
def create_trip(data: TripCreate, db: Session = Depends(get_db)):
    validate_references(data.bus_id, data.driver_id, data.route_id, db)

    trip = Trip(**data.model_dump())
    db.add(trip)

    try:
        db.commit()
        db.refresh(trip)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Trip could not be created")

    return trip


@router.get("/", response_model=list[TripResponse])
def get_trips(db: Session = Depends(get_db)):
    return db.query(Trip).order_by(Trip.trip_id).all()


@router.get("/{trip_id}", response_model=TripResponse)
def get_trip(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.trip_id == trip_id).first()

    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    return trip


@router.put("/{trip_id}", response_model=TripResponse)
def update_trip(trip_id: int, data: TripUpdate, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.trip_id == trip_id).first()

    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    updates = data.model_dump(exclude_unset=True)

    bus_id = updates.get("bus_id", trip.bus_id)
    driver_id = updates.get("driver_id", trip.driver_id)
    route_id = updates.get("route_id", trip.route_id)

    validate_references(bus_id, driver_id, route_id, db)

    for key, value in updates.items():
        setattr(trip, key, value)

    try:
        db.commit()
        db.refresh(trip)
    except IntegrityError:
        db.rollback()
        raise HTTPException(status_code=409, detail="Trip could not be updated")

    return trip


@router.delete("/{trip_id}")
def delete_trip(trip_id: int, db: Session = Depends(get_db)):
    trip = db.query(Trip).filter(Trip.trip_id == trip_id).first()

    if not trip:
        raise HTTPException(status_code=404, detail="Trip not found")

    db.delete(trip)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cannot delete trip because related records exist"
        )

    return {"message": "Trip deleted successfully"}
