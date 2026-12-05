import logging
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

DEV_JWT_SECRET = "dev-only-insecure-secret-change-me-0123456789"

class Settings(BaseSettings):
    database_url: str = "postgresql://terpbites:localdev@localhost:5432/terpbites"
    frontend_origin: str = "http://localhost:5173"
    # Signing key for access tokens. Set a long random value in .env for anything but local dev:
    #   python -c "import secrets; print(secrets.token_urlsafe(48))"
    jwt_secret: str = DEV_JWT_SECRET
    jwt_expire_minutes: int = 60 * 24 * 7
    # Comma-separated email domains allowed to register. Empty = allow any domain.
    allowed_email_domains: str = "umd.edu,terpmail.umd.edu"
    model_config = SettingsConfigDict(env_file=Path(__file__).resolve().parents[1] / ".env")

    @property
    def email_domains(self) -> list[str]:
        return [d.strip().lower() for d in self.allowed_email_domains.split(",") if d.strip()]

settings = Settings()

if settings.jwt_secret == DEV_JWT_SECRET:
    logging.getLogger("uvicorn.error").warning(
        "JWT_SECRET is the built-in development value; set JWT_SECRET in backend/.env before deploying.")
