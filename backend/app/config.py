import os
from dataclasses import dataclass, field


@dataclass(frozen=True)
class Settings:
    """Runtime configuration, read from environment variables by default."""

    database_url: str = field(
        default_factory=lambda: os.getenv("DATABASE_URL", "sqlite:///./event_booking.db")
    )
    jwt_secret: str = field(
        default_factory=lambda: os.getenv("JWT_SECRET", "dev-only-secret-change-me-in-production-please")
    )
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 60 * 12
    cors_origins: tuple[str, ...] = ("http://localhost:5173", "http://127.0.0.1:5173")
