
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.auth import get_current_user
from app.core.permissions import admin_only
from app.database.session import get_db
from app.models.driver import Driver
from app.models.user import User
from app.models.operator import Operator
from app.schemas.driver import DriverCreate, DriverUpdate, DriverResponse

router = APIRouter(
    prefix="/api/drivers",
    tags=["Driver Management"],
)


# CREATE DRIVER - ADMIN ONLY
@router.post("/", response_model=DriverResponse, status_code=201)
def create_driver(
    driver_data: DriverCreate,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only),
):
    user = db.query(User).filter(
        User.user_id == driver_data.user_id
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.role != "DRIVER":
        raise HTTPException(status_code=400, detail="User role must be DRIVER")

    if not user.is_active:
        raise HTTPException(status_code=400, detail="User account is inactive")

    operator = db.query(Operator).filter(
        Operator.operator_id == driver_data.operator_id
    ).first()

    if not operator:
        raise HTTPException(status_code=404, detail="Operator not found")

    existing = db.query(Driver).filter(
        (Driver.user_id == driver_data.user_id)
        | (Driver.license_number == driver_data.license_number)
    ).first()

    if existing:
        raise HTTPException(
            status_code=409,
            detail="Driver or license already exists"
        )

    new_driver = Driver(**driver_data.model_dump())

    try:
        db.add(new_driver)
        db.commit()
        db.refresh(new_driver)
        return new_driver
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Unable to create driver")


# GET ALL DRIVERS - AUTHENTICATED USERS
@router.get("/", response_model=list[DriverResponse])
def get_drivers(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    return db.query(Driver).order_by(Driver.driver_id.desc()).all()


# GET DRIVER BY ID - AUTHENTICATED USERS
@router.get("/{driver_id}", response_model=DriverResponse)
def get_driver(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    driver = db.query(Driver).filter(
        Driver.driver_id == driver_id
    ).first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")

    return driver


# UPDATE DRIVER - ADMIN ONLY
@router.put("/{driver_id}", response_model=DriverResponse)
def update_driver(
    driver_id: int,
    driver_data: DriverUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only),
):
    driver = db.query(Driver).filter(
        Driver.driver_id == driver_id
    ).first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")

    updates = driver_data.model_dump(exclude_unset=True)

    if "operator_id" in updates:
        operator = db.query(Operator).filter(
            Operator.operator_id == updates["operator_id"]
        ).first()

        if not operator:
            raise HTTPException(status_code=404, detail="Operator not found")

    if "license_number" in updates:
        duplicate = db.query(Driver).filter(
            Driver.license_number == updates["license_number"],
            Driver.driver_id != driver_id
        ).first()

        if duplicate:
            raise HTTPException(status_code=409, detail="License already exists")

    for key, value in updates.items():
        setattr(driver, key, value)

    try:
        db.commit()
        db.refresh(driver)
        return driver
    except Exception:
        db.rollback()
        raise HTTPException(status_code=500, detail="Unable to update driver")


# DELETE DRIVER - ADMIN ONLY
@router.delete("/{driver_id}")
def delete_driver(
    driver_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only),
):
    driver = db.query(Driver).filter(
        Driver.driver_id == driver_id
    ).first()

    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")

    try:
        db.delete(driver)
        db.commit()
        return {"message": "Driver deleted successfully"}
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Driver cannot be deleted because related records exist"
        )
