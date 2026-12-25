"""GET /api/notifications - synthesized from current, real DB state every
time it's called (no notifications table to go stale): overdue invoices,
the demo's current stage, and anything sitting in the unmatched queue."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app import repo
from app.config import get_config
from app.core.tax import due_date
from app.db.seed_loader import BUYER_GSTIN as APEX_GSTIN
from app.db.session import get_db
from app.schemas.api import Notification

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.get("", response_model=list[Notification])
def notifications(session: Session = Depends(get_db)) -> list[Notification]:
    config = get_config()
    as_of = config.demo_as_of_date
    suppliers_by_gstin = {s.gstin: s for s in repo.list_suppliers(session)}
    buyer_names = {b.gstin: b.name for b in repo.list_buyers(session)}

    items: list[Notification] = []

    overdue_count = 0
    worst_overdue_days = 0
    for row in repo.all_unpaid_invoices(session):
        supplier = suppliers_by_gstin.get(row.supplier_gstin)
        if supplier is None:
            continue
        due = due_date(row.acceptance_date, supplier.agreed_days, supplier.written_contract)
        days_overdue = (as_of - due).days
        if days_overdue > 0:
            overdue_count += 1
            worst_overdue_days = max(worst_overdue_days, days_overdue)

    if overdue_count:
        items.append(
            Notification(
                id="overdue-summary",
                severity="critical" if worst_overdue_days > 30 else "warning",
                text=f"{overdue_count} invoice(s) are now overdue, up to {worst_overdue_days} days past the legal deadline.",
            )
        )

    pending = repo.unmatched_queue(session, status="PENDING")
    if pending:
        items.append(
            Notification(
                id="unmatched-pending",
                severity="info",
                text=f"{len(pending)} bank transaction(s) need your review in the reconciliation queue.",
            )
        )

    if repo.get_demo_stage(session) == "established":
        apex_name = buyer_names.get(APEX_GSTIN, "Apex Auto OEM Ltd (Demo)")
        items.append(
            Notification(
                id="stage-established",
                severity="info",
                text=f"{apex_name}'s score is now ESTABLISHED after the latest reconciliation run.",
            )
        )

    return items
