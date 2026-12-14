
from getpass import getpass

from app.database.session import SessionLocal
from app.models.user import User
from app.core.security import hash_password

EMAIL = "rutujdhere2005@gmail.com"

def main():
    password = getpass("Enter new admin password: ")
    confirm = getpass("Confirm new admin password: ")

    if not password or password != confirm:
        print("Error: Passwords are empty or do not match.")
        return

    if len(password.encode("utf-8")) > 72:
        print("Error: Use a password of 72 bytes or fewer.")
        return

    db = SessionLocal()

    try:
        user = db.query(User).filter(User.email == EMAIL).first()

        if not user:
            print("Admin account not found.")
            return

        if user.role != "ADMIN":
            print("This account is not an ADMIN account.")
            return

        user.password_hash = hash_password(password)
        db.commit()

        print("Admin password reset successfully.")

    except Exception as error:
        db.rollback()
        print("Password reset failed:", error)

    finally:
        db.close()

if __name__ == "__main__":
    main()
