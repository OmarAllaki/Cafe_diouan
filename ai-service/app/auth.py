"""Inter-service authentication via X-Internal-Key header."""

import hmac
from fastapi import Depends, Header, HTTPException, status

from app.config import Settings, get_settings


def verify_internal_key(
    x_internal_key: str | None = Header(default=None, alias="X-Internal-Key"),
    settings: Settings = Depends(get_settings),
) -> None:
    """Validate the X-Internal-Key header against the configured internal API key."""
    expected = settings.internal_api_key
    if not x_internal_key or not expected or not hmac.compare_digest(x_internal_key, expected):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing X-Internal-Key header",
        )
