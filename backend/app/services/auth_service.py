from sqlalchemy.orm import Session

from app.models import User
from app.schemas import UserCreate
from app.security import hash_password


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def register(self, data: UserCreate) -> User:
        user = User(
            name=data.name,
            email=data.email.lower(),
            password_hash=hash_password(data.password),
        )
        self.db.add(user)
        self.db.commit()
        return user
