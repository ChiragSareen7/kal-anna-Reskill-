"""Upload limits, filename handling, CORS and security headers. Every rule
here exists because the audit checklist (plan Section 11) checks for it."""

from __future__ import annotations

import os
import re
import time
from collections import defaultdict
from dataclasses import dataclass, field

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import Response

GSTR1_MAX_BYTES = 5 * 1024 * 1024
BANK_CSV_MAX_BYTES = 2 * 1024 * 1024
COMPLIANCE_DOC_MAX_BYTES = 2 * 1024 * 1024

ALLOWED_UPLOAD_EXTENSIONS = {".json", ".csv"}
SAFE_FILENAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 ._-]{0,119}$")

# Magic-byte signatures for the Document Vault (Phase 2, Round 1) - the only
# upload feature in this app that writes a file to disk. The client-supplied
# filename/Content-Type header is never trusted for this decision: the file
# is sniffed by its actual bytes.
_MIME_SIGNATURES: tuple[tuple[bytes, str, str], ...] = (
    (b"%PDF-", "application/pdf", ".pdf"),
    (b"\x89PNG\r\n\x1a\n", "image/png", ".png"),
    (b"\xff\xd8\xff", "image/jpeg", ".jpg"),
)


def sniff_mime(data: bytes) -> tuple[str, str] | None:
    """Returns (mime_type, extension) by inspecting the file's actual
    leading bytes, or None if it doesn't match an allowed type. Never
    trust a client-supplied filename or Content-Type for this."""
    for signature, mime_type, extension in _MIME_SIGNATURES:
        if data.startswith(signature):
            return mime_type, extension
    return None

RATE_LIMIT_WINDOW_SECONDS = 60
RATE_LIMIT_MAX_REQUESTS = 30


def sanitize_filename(name: str) -> str:
    """Never trust a client-supplied filename as a path. This app never
    writes uploads to disk at all (everything is parsed in memory), but any
    filename shown back to the user still goes through this check first."""
    base = os.path.basename(name or "upload")
    if not SAFE_FILENAME.match(base):
        return "upload"
    return base


def check_extension(filename: str, allowed: set[str] = ALLOWED_UPLOAD_EXTENSIONS) -> bool:
    _, _, ext = filename.rpartition(".")
    return f".{ext.lower()}" in allowed if ext else False


@dataclass
class _RateLimiter:
    window_seconds: int
    max_requests: int
    hits: dict[str, list[float]] = field(default_factory=lambda: defaultdict(list))

    def allow(self, key: str) -> bool:
        now = time.monotonic()
        recent = [t for t in self.hits[key] if now - t < self.window_seconds]
        recent.append(now)
        self.hits[key] = recent
        return len(recent) <= self.max_requests


upload_rate_limiter = _RateLimiter(RATE_LIMIT_WINDOW_SECONDS, RATE_LIMIT_MAX_REQUESTS)
reconcile_rate_limiter = _RateLimiter(RATE_LIMIT_WINDOW_SECONDS, RATE_LIMIT_MAX_REQUESTS)


class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    """Adds the headers the audit checklist looks for on every response."""

    async def dispatch(self, request: Request, call_next) -> Response:
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = "default-src 'none'; frame-ancestors 'none'"
        response.headers["X-Frame-Options"] = "DENY"
        return response
