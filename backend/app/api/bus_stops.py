
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.bus_stop import BusStop
from app.schemas.bus_stop import (
    BusStopCreate,
    BusStopUpdate,
    BusStopResponse,
)

router = APIRouter(
    prefix="/api/bus-stops",
    tags=["Bus Stops"]
)


@router.post("/", response_model=BusStopResponse, status_code=status.HTTP_201_CREATED)
def create_bus_stop(data: BusStopCreate, db: Session = Depends(get_db)):
    bus_stop = BusStop(**data.model_dump())

    db.add(bus_stop)
    db.commit()
    db.refresh(bus_stop)

    return bus_stop


@router.get("/", response_model=list[BusStopResponse])
def get_bus_stops(db: Session = Depends(get_db)):
    return db.query(BusStop).order_by(BusStop.stop_id).all()


@router.get("/{stop_id}", response_model=BusStopResponse)
def get_bus_stop(stop_id: int, db: Session = Depends(get_db)):
    bus_stop = db.query(BusStop).filter(
        BusStop.stop_id == stop_id
    ).first()

    if not bus_stop:
        raise HTTPException(
            status_code=404,
            detail="Bus stop not found"
        )

    return bus_stop


@router.put("/{stop_id}", response_model=BusStopResponse)
def update_bus_stop(
    stop_id: int,
    data: BusStopUpdate,
    db: Session = Depends(get_db)
):
    bus_stop = db.query(BusStop).filter(
        BusStop.stop_id == stop_id
    ).first()

    if not bus_stop:
        raise HTTPException(
            status_code=404,
            detail="Bus stop not found"
        )

    update_data = data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(bus_stop, key, value)

    db.commit()
    db.refresh(bus_stop)

    return bus_stop


@router.delete("/{stop_id}")
def delete_bus_stop(stop_id: int, db: Session = Depends(get_db)):
    bus_stop = db.query(BusStop).filter(
        BusStop.stop_id == stop_id
    ).first()

    if not bus_stop:
        raise HTTPException(
            status_code=404,
            detail="Bus stop not found"
        )

    db.delete(bus_stop)
    db.commit()

    return {"message": "Bus stop deleted successfully"}
