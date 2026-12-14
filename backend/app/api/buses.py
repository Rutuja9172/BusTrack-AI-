
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.bus import Bus
from app.models.operator import Operator
from app.schemas.bus import BusCreate, BusUpdate, BusResponse
from app.api.auth import get_current_user
from app.core.permissions import admin_only

router = APIRouter(
    prefix="/api/buses",
    tags=["Bus Management"],
)


# CREATE BUS - ADMIN ONLY
@router.post(
    "/",
    response_model=BusResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_bus(
    bus_data: BusCreate,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only),
):
    operator = db.query(Operator).filter(
        Operator.operator_id == bus_data.operator_id
    ).first()

    if not operator:
        raise HTTPException(
            status_code=404,
            detail="Operator not found",
        )

    existing_bus = db.query(Bus).filter(
        Bus.registration_number == bus_data.registration_number
    ).first()

    if existing_bus:
        raise HTTPException(
            status_code=409,
            detail="Registration number already exists",
        )

    new_bus = Bus(**bus_data.model_dump())

    try:
        db.add(new_bus)
        db.commit()
        db.refresh(new_bus)
        return new_bus
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create bus",
        )


# GET ALL BUSES - AUTHENTICATED USERS
@router.get("/", response_model=list[BusResponse])
def get_buses(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Bus).order_by(Bus.bus_id.desc()).all()


# GET BUS BY ID - AUTHENTICATED USERS
@router.get("/{bus_id}", response_model=BusResponse)
def get_bus(
    bus_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    bus = db.query(Bus).filter(
        Bus.bus_id == bus_id
    ).first()

    if not bus:
        raise HTTPException(
            status_code=404,
            detail="Bus not found",
        )

    return bus


# UPDATE BUS - ADMIN ONLY
@router.put("/{bus_id}", response_model=BusResponse)
def update_bus(
    bus_id: int,
    bus_data: BusUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only),
):
    bus = db.query(Bus).filter(
        Bus.bus_id == bus_id
    ).first()

    if not bus:
        raise HTTPException(
            status_code=404,
            detail="Bus not found",
        )

    updates = bus_data.model_dump(exclude_unset=True)

    if "operator_id" in updates:
        operator = db.query(Operator).filter(
            Operator.operator_id == updates["operator_id"]
        ).first()

        if not operator:
            raise HTTPException(
                status_code=404,
                detail="Operator not found",
            )

    if "registration_number" in updates:
        duplicate = db.query(Bus).filter(
            Bus.registration_number == updates["registration_number"],
            Bus.bus_id != bus_id,
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Registration number already exists",
            )

    for key, value in updates.items():
        setattr(bus, key, value)

    try:
        db.commit()
        db.refresh(bus)
        return bus
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update bus",
        )


# DELETE BUS - ADMIN ONLY
@router.delete("/{bus_id}")
def delete_bus(
    bus_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only),
):
    bus = db.query(Bus).filter(
        Bus.bus_id == bus_id
    ).first()

    if not bus:
        raise HTTPException(
            status_code=404,
            detail="Bus not found",
        )

    try:
        db.delete(bus)
        db.commit()
        return {"message": "Bus deleted successfully"}
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Bus cannot be deleted because related records exist",
        )
