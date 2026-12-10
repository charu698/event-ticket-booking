from sqlalchemy import select
from sqlalchemy.orm import Session

from app.config import Settings
from app.errors import AuthenticationError, ConflictError
from app.models import User
from app.schemas import LoginRequest, TokenResponse, UserCreate, UserOut
from app.security import create_access_token, hash_password, verify_password


class AuthService:
    def __init__(self, db: Session, settings: Settings):
        self.db = db
        self.settings = settings

    def register(self, data: UserCreate) -> User:
        email = data.email.lower()
        if self._find_by_email(email):
            raise ConflictError("Email is already registered")
        user = User(name=data.name, email=email, password_hash=hash_password(data.password))
        self.db.add(user)
        self.db.commit()
        return user

    def login(self, data: LoginRequest) -> TokenResponse:
        user = self._find_by_email(data.email.lower())
        if user is None or not verify_password(data.password, user.password_hash):
            raise AuthenticationError("Invalid email or password")
        token = create_access_token(
            str(user.id),
            self.settings.jwt_secret,
            self.settings.jwt_algorithm,
            self.settings.access_token_minutes,
        )
        return TokenResponse(access_token=token, user=UserOut.model_validate(user))

    def _find_by_email(self, email: str) -> User | None:
        return self.db.scalar(select(User).where(User.email == email))
