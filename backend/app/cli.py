"""Small admin CLI. Run from backend/ with the virtualenv active:

    python -m app.cli make-admin someone@school.edu.ph
    python -m app.cli remove-admin someone@school.edu.ph

The first administrator has to be created this way, because only an admin
can change roles in the app. The user must already be registered.
"""
import sys

from app.database import SessionLocal
from app.models.schema import User

USAGE = "usage: python -m app.cli (make-admin|remove-admin) EMAIL"


def set_role(email: str, role: str) -> int:
    db = SessionLocal()
    try:
        user = db.query(User).filter(User.email == email.strip().lower()).first()
        if user is None:
            print(f"No user with email {email}. Register the account first.")
            return 1
        user.role = role
        user.token_version = (user.token_version or 0) + 1
        db.commit()
        print(f"{user.email} is now {role}. They need to sign in again.")
        return 0
    finally:
        db.close()


def main(argv: list[str]) -> int:
    if len(argv) != 2 or argv[0] not in ("make-admin", "remove-admin"):
        print(USAGE)
        return 2
    return set_role(argv[1], "admin" if argv[0] == "make-admin" else "professor")


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
