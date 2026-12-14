
from fastapi import Depends, HTTPException, status

from app.api.auth import get_current_user


def require_roles(*allowed_roles):
    def role_checker(current_user=Depends(get_current_user)):
        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action"
            )

        return current_user

    return role_checker


admin_only = require_roles("ADMIN")

admin_or_operator = require_roles("ADMIN", "OPERATOR_ADMIN")

driver_only = require_roles("DRIVER")

passenger_only = require_roles("PASSENGER")
