
from typing import Literal, Optional
from pydantic import BaseModel, ConfigDict, Field, EmailStr


UserRole = Literal[
    "PASSENGER",
    "DRIVER",
    "ADMIN",
    "OPERATOR_ADMIN"
]


class UserCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: EmailStr
    phone: Optional[str] = Field(default=None, max_length=20)
    password: str = Field(min_length=8, max_length=72)
    role: UserRole = "PASSENGER"


class UserUpdate(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=100)
    email: Optional[EmailStr] = None
    phone: Optional[str] = Field(default=None, max_length=20)
    role: Optional[UserRole] = None
    is_active: Optional[bool] = None


class UserResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    user_id: int
    full_name: str
    email: str
    phone: Optional[str]
    role: str
    is_active: bool
