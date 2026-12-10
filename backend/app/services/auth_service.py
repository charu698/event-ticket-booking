from sqlalchemy import select
from sqlalchemy.orm import Session

from app.errors import ConflictError
from app.models import User
from app.schemas import UserCreate
from app.security import hash_password


class AuthService:
    def __init__(self, db: Session):
        self.db = db

    def register(self, data: UserCreate) -> User:
        email = data.email.lower()
        if self.db.scalar(select(User).where(User.email == email)):
            raise ConflictError("Email is already registered")
        user = User(
            name=data.name,
            email=email,
            password_hash=hash_password(data.password),
        )
        self.db.add(user)
        self.db.commit()
        return user
