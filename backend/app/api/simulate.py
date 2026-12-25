"""POST /api/simulate/payout - Page 09's one-click NBFC payout mock.
Always succeeds after a short delay. No money moves; clearly labelled."""

from __future__ import annotations

import asyncio

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import get_config
from app.db.models import InvoiceRow
from app.db.session import get_db
from app.schemas.api import PayoutRequest, PayoutResponse

router = APIRouter(prefix="/api/simulate", tags=["simulate"])

SIMULATED_DELAY_SECONDS = 3.0


@router.post("/payout", response_model=PayoutResponse)
async def payout(payload: PayoutRequest, session: Session = Depends(get_db)) -> PayoutResponse:
    await asyncio.sleep(SIMULATED_DELAY_SECONDS)

    as_of = get_config().demo_as_of_date
    total = 0.0
    for invoice_no in payload.invoice_nos:
        row = session.get(InvoiceRow, invoice_no)
        if row is None:
            continue
        total += row.value
        row.status = "PAID"
        row.paid_date = as_of
        row.method = "SIMULATED_NBFC_PAYOUT"
        row.confidence = 1.0
        row.source_batch = "simulated_payout"
    session.commit()

    return PayoutResponse(
        status="SUCCESS",
        message="SIMULATED. No money moved. Settled within 45 days; tax deferral recorded as avoided.",
        invoice_nos=payload.invoice_nos,
        total_amount=round(total, 2),
    )
