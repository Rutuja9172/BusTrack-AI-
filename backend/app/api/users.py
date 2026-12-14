
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.models.user import User
from app.schemas.user import UserCreate, UserUpdate, UserResponse
from app.core.security import hash_password
from app.core.permissions import admin_only

router = APIRouter(
    prefix="/api/users",
    tags=["User Management"]
)


# CREATE USER - ADMIN ONLY
@router.post(
    "/",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED
)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only)
):
    existing_user = db.query(User).filter(
        User.email == data.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered"
        )

    if data.phone:
        existing_phone = db.query(User).filter(
            User.phone == data.phone
        ).first()

        if existing_phone:
            raise HTTPException(
                status_code=409,
                detail="Phone number already registered"
            )

    new_user = User(
        full_name=data.full_name,
        email=data.email,
        phone=data.phone,
        password_hash=hash_password(data.password),
        role=data.role,
        is_active=True
    )

    try:
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to create user"
        )


# GET ALL USERS - ADMIN ONLY
@router.get("/", response_model=list[UserResponse])
def get_users(
    db: Session = Depends(get_db),
    current_user=Depends(admin_only)
):
    return db.query(User).order_by(
        User.user_id.desc()
    ).all()


# GET USER BY ID - ADMIN ONLY
@router.get("/{user_id}", response_model=UserResponse)
def get_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only)
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    return user


# UPDATE USER - ADMIN ONLY
@router.put("/{user_id}", response_model=UserResponse)
def update_user(
    user_id: int,
    data: UserUpdate,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only)
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    updates = data.model_dump(exclude_unset=True)

    if "email" in updates:
        duplicate = db.query(User).filter(
            User.email == updates["email"],
            User.user_id != user_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Email already registered"
            )

    if "phone" in updates and updates["phone"]:
        duplicate = db.query(User).filter(
            User.phone == updates["phone"],
            User.user_id != user_id
        ).first()

        if duplicate:
            raise HTTPException(
                status_code=409,
                detail="Phone number already registered"
            )

    # Prevent accidental removal or demotion of the current admin
    if user_id == current_user.user_id:
        if updates.get("role", user.role) != "ADMIN":
            raise HTTPException(
                status_code=400,
                detail="You cannot change your own admin role"
            )
        if updates.get("is_active", user.is_active) is False:
            raise HTTPException(
                status_code=400,
                detail="You cannot deactivate your own account"
            )

    for key, value in updates.items():
        setattr(user, key, value)

    try:
        db.commit()
        db.refresh(user)
        return user
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=500,
            detail="Unable to update user"
        )


# DELETE USER - ADMIN ONLY
@router.delete("/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(admin_only)
):
    user = db.query(User).filter(
        User.user_id == user_id
    ).first()

    if not user:
        raise HTTPException(
            status_code=404,
            detail="User not found"
        )

    if user.user_id == current_user.user_id:
        raise HTTPException(
            status_code=400,
            detail="You cannot delete your own account"
        )

    try:
        db.delete(user)
        db.commit()
        return {"message": "User deleted successfully"}
    except Exception:
        db.rollback()
        raise HTTPException(
            status_code=409,
            detail="User cannot be deleted because related records exist"
        )
