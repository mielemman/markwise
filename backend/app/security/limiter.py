from slowapi import Limiter
from slowapi.util import get_remote_address
from starlette.requests import Request

from app.config import settings


def client_ip(request: Request) -> str:
    """Rate-limit key: the caller's IP address.

    On Render every request reaches the app from the proxy, so without
    TRUST_PROXY_HEADERS all users would share one limit. With it, the first
    address in X-Forwarded-For (the original client) is used instead.
    """
    if settings.TRUST_PROXY_HEADERS:
        forwarded = request.headers.get("x-forwarded-for", "")
        first = forwarded.split(",")[0].strip()
        if first:
            return first
    return get_remote_address(request)


limiter = Limiter(key_func=client_ip)
