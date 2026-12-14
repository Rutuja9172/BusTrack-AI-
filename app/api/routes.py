
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.database.session import get_db
from app.models.route import Route
from app.models.operator import Operator
from app.schemas.route import RouteCreate, RouteUpdate, RouteResponse

router = APIRouter(
    prefix="/api/routes",
    tags=["Routes"]
)


@router.post("/", response_model=RouteResponse, status_code=status.HTTP_201_CREATED)
def create_route(data: RouteCreate, db: Session = Depends(get_db)):
    operator = db.query(Operator).filter(
        Operator.operator_id == data.operator_id
    ).first()

    if not operator:
        raise HTTPException(status_code=404, detail="Operator not found")

    route = Route(**data.model_dump())
    db.add(route)

    try:
        db.commit()
        db.refresh(route)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Route code already exists for this operator"
        )

    return route


@router.get("/", response_model=list[RouteResponse])
def get_routes(db: Session = Depends(get_db)):
    return db.query(Route).order_by(Route.route_id).all()


@router.get("/{route_id}", response_model=RouteResponse)
def get_route(route_id: int, db: Session = Depends(get_db)):
    route = db.query(Route).filter(
        Route.route_id == route_id
    ).first()

    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    return route


@router.put("/{route_id}", response_model=RouteResponse)
def update_route(
    route_id: int,
    data: RouteUpdate,
    db: Session = Depends(get_db)
):
    route = db.query(Route).filter(
        Route.route_id == route_id
    ).first()

    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    update_data = data.model_dump(exclude_unset=True)

    if "operator_id" in update_data:
        operator = db.query(Operator).filter(
            Operator.operator_id == update_data["operator_id"]
        ).first()

        if not operator:
            raise HTTPException(status_code=404, detail="Operator not found")

    for key, value in update_data.items():
        setattr(route, key, value)

    try:
        db.commit()
        db.refresh(route)
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Route code already exists for this operator"
        )

    return route


@router.delete("/{route_id}")
def delete_route(route_id: int, db: Session = Depends(get_db)):
    route = db.query(Route).filter(
        Route.route_id == route_id
    ).first()

    if not route:
        raise HTTPException(status_code=404, detail="Route not found")

    db.delete(route)

    try:
        db.commit()
    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="Cannot delete route because it is being used by another record"
        )

    return {"message": "Route deleted successfully"}
