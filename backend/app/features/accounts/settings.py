"""Accounts-only settings, read from the same backend/.env as app/config.py."""
import logging
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_SECRET = "dev-only-insecure-secret-change-me-0123456789"


class AuthSettings(BaseSettings):
    # Signing key for access tokens. Set a long random value in .env for anything but local dev:
    #   python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret: str = DEV_JWT_SECRET
    jwt_expire_minutes: int = 60 * 24 * 7
    # Comma-separated email domains allowed to register. Empty = allow any domain.
    allowed_email_domains: str = "umd.edu,terpmail.umd.edu"
    model_config = SettingsConfigDict(env_file=(".env", Path(__file__).resolve().parents[3] / ".env"),
                                      extra="ignore")

    @property
    def email_domains(self) -> list[str]:
        return [d.strip().lower() for d in self.allowed_email_domains.split(",") if d.strip()]


auth_settings = AuthSettings()

if auth_settings.jwt_secret == DEV_JWT_SECRET:
    logging.getLogger("uvicorn.error").warning(
        "JWT_SECRET is the built-in development value; set JWT_SECRET in backend/.env before deploying.")
