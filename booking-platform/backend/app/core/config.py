from functools import lru_cache
from typing import List

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Konfiguracja aplikacji czytana ze zmiennych środowiskowych (.env)."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    APP_NAME: str = "Zarezerwuj.To Booking Platform"
    API_V1_PREFIX: str = "/api/v1"
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    SECRET_KEY: str = "dev-secret-change-me-in-production-please-32chars"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    ALGORITHM: str = "HS256"

    # Baza danych (PostgreSQL). Dla testów można podać sqlite+aiosqlite://
    DATABASE_URL: str = "postgresql+asyncpg://zarezerwujto:secret@localhost:5432/zarezerwujto"
    DB_ECHO: bool = False
    DB_POOL_SIZE: int = 10
    DB_MAX_OVERFLOW: int = 20

    # CORS
    CORS_ORIGINS: List[str] = ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"]

    # Płatności
    STRIPE_SECRET_KEY: str = ""
    STRIPE_WEBHOOK_SECRET: str = ""
    P24_MERCHANT_ID: str = ""
    P24_CRC: str = ""
    P24_API_KEY: str = ""
    PAYMENT_CURRENCY: str = "PLN"
    DEPOSIT_PERCENT: int = 20

    # Powiadomienia
    SMTP_HOST: str = ""
    SMTP_PORT: int = 587
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    SMTP_FROM: str = "no-reply@zarezerwuj.to"
    EMAIL_BACKEND: str = "console"  # console | smtp
    SMS_BACKEND: str = "console"  # console | twilio | smsapi
    TWILIO_ACCOUNT_SID: str = ""
    TWILIO_AUTH_TOKEN: str = ""
    TWILIO_FROM_NUMBER: str = ""
    SMSAPI_TOKEN: str = ""

    # Pliki / upload
    UPLOAD_DIR: str = "uploads"
    MAX_UPLOAD_MB: int = 8

    # Biznes
    PLATFORM_COMMISSION_PERCENT: int = 5
    PREMIUM_PRICE_PLN: int = 99
    FREE_SALON_LIMIT: int = 1

    # Google OAuth (logowanie)
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""
    GOOGLE_REDIRECT_URI: str = "http://localhost:5173/auth/google/callback"

    @property
    def is_sqlite(self) -> bool:
        return self.DATABASE_URL.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
