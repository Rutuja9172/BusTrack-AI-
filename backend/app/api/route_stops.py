
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.session import get_db
from app.models.route_stop import RouteStop
from app.models.route import Route
from app.models.bus_stop import BusStop
from app.schemas.route_stop import (
    RouteStopCreate,
    RouteStopUpdate,
    RouteStopResponse,
)

router = APIRouter(
    prefix="/api/route-stops",
    tags=["Route Stops"]
)


@router.post("/", response_model=RouteStopResponse,
             status_code=status.HTTP_201_CREATED)
def create_route_stop(data: RouteStopCreate, db: Session = Depends(get_db)):

    route = db.query(Route).filter(
        Route.route_id == data.route_id
    ).first()

    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    stop = db.query(BusStop).filter(
        BusStop.stop_id == data.stop_id
    ).first()

    if not stop:
        raise HTTPException(status_code=404, detail="Bus stop not found")

    route_stop = RouteStop(**data.model_dump())
    db.add(route_stop)

    try:
        db.commit()
        db.refresh(route_stop)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This stop sequence already exists for this route"
        )

    return route_stop


@router.get("/", response_model=list[RouteStopResponse])
def get_route_stops(db: Session = Depends(get_db)):
    return db.query(RouteStop).order_by(
        RouteStop.route_id,
        RouteStop.stop_sequence
    ).all()


@router.get("/{route_stop_id}", response_model=RouteStopResponse)
def get_route_stop(route_stop_id: int, db: Session = Depends(get_db)):

    route_stop = db.query(RouteStop).filter(
        RouteStop.route_stop_id == route_stop_id
    ).first()

    if not route_stop:
        raise HTTPException(status_code=404, detail="Route stop not found")

    return route_stop


@router.put("/{route_stop_id}", response_model=RouteStopResponse)
def update_route_stop(
    route_stop_id: int,
    data: RouteStopUpdate,
    db: Session = Depends(get_db)
):
    route_stop = db.query(RouteStop).filter(
        RouteStop.route_stop_id == route_stop_id
    ).first()

    if not route_stop:
        raise HTTPException(status_code=404, detail="Route stop not found")

    update_data = data.model_dump(exclude_unset=True)

    if "route_id" in update_data:
        route = db.query(Route).filter(
            Route.route_id == update_data["route_id"]
        ).first()
        if not route:
            raise HTTPException(status_code=404, detail="Route not found")

    if "stop_id" in update_data:
        stop = db.query(BusStop).filter(
            BusStop.stop_id == update_data["stop_id"]
        ).first()
        if not stop:
            raise HTTPException(status_code=404, detail="Bus stop not found")

    for key, value in update_data.items():
        setattr(route_stop, key, value)

    try:
        db.commit()
        db.refresh(route_stop)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="This stop sequence already exists for this route"
        )

    return route_stop


@router.delete("/{route_stop_id}")
def delete_route_stop(route_stop_id: int, db: Session = Depends(get_db)):

    route_stop = db.query(RouteStop).filter(
        RouteStop.route_stop_id == route_stop_id
    ).first()

    if not route_stop:
        raise HTTPException(status_code=404, detail="Route stop not found")

    db.delete(route_stop)
    db.commit()

    return {"message": "Route stop deleted successfully"}
