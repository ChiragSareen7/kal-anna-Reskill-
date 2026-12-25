"""POST /api/quotes/buffer - Page 05's three-option lateness buffer."""

from __future__ import annotations

from fastapi import APIRouter

from app.core.quotes import three_quote_options
from app.schemas.api import BufferQuoteRequest, BufferQuoteResponse

router = APIRouter(prefix="/api/quotes", tags=["quotes"])


@router.post("/buffer", response_model=BufferQuoteResponse)
def buffer_quote(payload: BufferQuoteRequest) -> BufferQuoteResponse:
    options = three_quote_options(
        value=payload.value,
        rate=payload.rate,
        baseline_days=payload.baseline_days,
        median_days=payload.median_days,
        p75_days=payload.p75_days,
    )
    return BufferQuoteResponse(options=options)
