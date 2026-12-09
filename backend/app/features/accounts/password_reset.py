"""Email delivery and purpose-specific reset tokens."""
import logging
import smtplib
import ssl
from datetime import datetime, timedelta, timezone
from email.message import EmailMessage
from hashlib import sha256
from threading import Lock
from time import monotonic
from urllib.parse import urlencode, urlsplit
from uuid import UUID

import jwt
from fastapi import HTTPException

from ...config import settings as app_settings
from .settings import auth_settings as settings

_LOG = logging.getLogger(__name__)
_LOOPBACK = {"localhost", "127.0.0.1", "::1"}
_WINDOW = 15 * 60
_attempts: dict[tuple[str, str], tuple[float, int]] = {}
_lock = Lock()


def limit_attempt(kind: str, value: str, maximum: int) -> None:
    """Bound a single worker's reset traffic without keeping addresses in memory."""
    now = monotonic()
    key = (kind, sha256(value.encode()).hexdigest())
    with _lock:
        expires, count = _attempts.get(key, (now + _WINDOW, 0))
        if expires <= now:
            expires, count = now + _WINDOW, 0
        if key not in _attempts and len(_attempts) >= 4096:
            for expired in [k for k, (until, _) in _attempts.items() if until <= now]:
                del _attempts[expired]
            if len(_attempts) >= 4096:
                raise HTTPException(429, "Too many reset requests. Try again later.")
        if count >= maximum:
            raise HTTPException(429, "Too many reset requests. Try again later.")
        _attempts[key] = (expires, count + 1)


def reset_origin() -> str | None:
    origin = app_settings.frontend_origin.rstrip("/")
    url = urlsplit(origin)
    secure = url.scheme == "https" or (url.scheme == "http" and url.hostname in _LOOPBACK)
    if (not secure or not url.hostname or url.username or url.password or url.path or url.query
            or url.fragment or not settings.reset_smtp_host or not settings.reset_smtp_from
            or len(reset_key()) < 32 or reset_key() == settings.jwt_secret
            or bool(settings.reset_smtp_user) != bool(settings.reset_smtp_password.get_secret_value())):
        return None
    if settings.reset_local_inbox and (
        url.hostname not in _LOOPBACK or settings.reset_smtp_host not in _LOOPBACK
        or urlsplit(app_settings.database_url).hostname not in _LOOPBACK or settings.reset_smtp_user
    ):
        return None
    return origin


def reset_key() -> str:
    return settings.password_reset_secret.get_secret_value()


def create_reset_token(user_id: UUID, version: int) -> str:
    return jwt.encode(
        {"sub": str(user_id), "ver": version, "aud": "terpbites-password-reset",
         "exp": datetime.now(timezone.utc) + timedelta(minutes=15)},
        reset_key(), algorithm="HS256",
    )


def decode_reset_token(token: str) -> tuple[UUID, int] | None:
    if len(reset_key()) < 32 or reset_key() == settings.jwt_secret:
        return None
    try:
        payload = jwt.decode(token, reset_key(), algorithms=["HS256"], audience="terpbites-password-reset",
                             options={"require": ["sub", "ver", "aud", "exp"]})
        return UUID(payload["sub"]), int(payload["ver"])
    except (jwt.PyJWTError, ValueError, TypeError):
        return None


def send_reset_email(recipient: str, origin: str, token: str) -> None:
    link = f"{origin}/login#" + urlencode({"reset": token})
    message = EmailMessage()
    message["From"] = settings.reset_smtp_from
    message["To"] = recipient
    message["Subject"] = "Reset your TerpBites password"
    message.set_content(
        f"Use this link to choose a new TerpBites password:\n\n{link}\n\n"
        "This link expires in 15 minutes. If you did not request it, you can ignore this email."
    )
    try:
        tls = ssl.create_default_context()
        host, port = settings.reset_smtp_host, settings.reset_smtp_port
        implicit_tls = port == 465 and not settings.reset_local_inbox
        if implicit_tls:
            smtp = smtplib.SMTP_SSL(host, port, timeout=10, context=tls)
        else:
            smtp = smtplib.SMTP(host, port, timeout=10)
        with smtp:
            if not implicit_tls and not settings.reset_local_inbox:
                smtp.starttls(context=tls)
            if settings.reset_smtp_user:
                smtp.login(settings.reset_smtp_user, settings.reset_smtp_password.get_secret_value())
            smtp.send_message(message)
    except (OSError, ValueError, smtplib.SMTPException):
        _LOG.warning("Password reset email delivery failed. Check SMTP settings.")
