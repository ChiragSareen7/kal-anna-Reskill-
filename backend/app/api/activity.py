"""GET /api/activity/recent - a live-feeling activity feed, built from real
paid_date values already in the database. Nothing here is randomised or
fabricated; it's just the most recent genuine payment events, formatted
as sentences."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import repo
from app.db.session import get_db
from app.schemas.api import ActivityEvent

router = APIRouter(prefix="/api/activity", tags=["activity"])


@router.get("/recent", response_model=list[ActivityEvent])
def recent(limit: int = 20, session: Session = Depends(get_db)) -> list[ActivityEvent]:
    rows = repo.recent_paid_invoices(session, limit=limit)
    supplier_names = repo.supplier_names_by_gstin(session)
    buyer_names = {b.gstin: b.name for b in repo.list_buyers(session)}

    events: list[ActivityEvent] = []
    for row in rows:
        supplier_name = supplier_names.get(row.supplier_gstin, "A supplier")
        buyer_name = buyer_names.get(row.buyer_gstin, "A buyer")
        days = (row.paid_date - row.acceptance_date).days if row.paid_date else None
        on_time = days is not None and days <= 45
        text = (
            f"{supplier_name} was paid by {buyer_name} - "
            f"₹{row.value:,.0f} in {days} days" if days is not None else f"{supplier_name} was paid by {buyer_name}"
        )
        events.append(
            ActivityEvent(
                id=row.invoice_no,
                kind="PAYMENT_ON_TIME" if on_time else "PAYMENT_LATE",
                text=text,
                amount=row.value,
                date=row.paid_date.isoformat() if row.paid_date else "",
            )
        )
    return events
