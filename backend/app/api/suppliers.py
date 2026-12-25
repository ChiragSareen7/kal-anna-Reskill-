"""The multi-buyer Supplier Control Center: every buyer this supplier
sells to, each one's score, outstanding amount, and the supplier's full
payment history across all of them in one place."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import repo
from app.analytics import monthly_paid_trend
from app.config import get_config
from app.core.insights import generate_insights
from app.db.session import get_db
from app.schemas.api import SupplierBuyerSummary, SupplierOverviewResponse, SupplierPaymentRow
from app.schemas.domain import Supplier
from app.scoring_service import compute_buyer_score

router = APIRouter(prefix="/api/suppliers", tags=["suppliers"])


@router.get("", response_model=list[Supplier])
def list_suppliers(session: Session = Depends(get_db)) -> list[Supplier]:
    return [repo.supplier_row_to_core(s) for s in repo.list_suppliers(session)]


@router.get("/{gstin}/overview", response_model=SupplierOverviewResponse)
def overview(gstin: str, session: Session = Depends(get_db)) -> SupplierOverviewResponse:
    supplier = repo.supplier_by_gstin(session, gstin)
    if supplier is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown supplier GSTIN.", "details": []})

    config = get_config()
    rows = repo.invoices_for_supplier(session, gstin)
    buyers_by_gstin = {b.gstin: b for b in repo.list_buyers(session)}

    by_buyer: dict[str, list] = {}
    for row in rows:
        by_buyer.setdefault(row.buyer_gstin, []).append(row)

    buyer_summaries: list[SupplierBuyerSummary] = []
    payment_history: list[SupplierPaymentRow] = []
    total_outstanding = 0.0
    total_paid_amount = 0.0

    for buyer_gstin, buyer_rows in by_buyer.items():
        buyer = buyers_by_gstin.get(buyer_gstin)
        if buyer is None:
            continue
        score = compute_buyer_score(session, buyer, config)
        outstanding = sum(r.value for r in buyer_rows if r.status == "UNPAID")
        paid_amount = sum(r.value for r in buyer_rows if r.status == "PAID")
        total_outstanding += outstanding
        total_paid_amount += paid_amount

        buyer_summaries.append(
            SupplierBuyerSummary(
                buyer_gstin=buyer_gstin,
                buyer_name=buyer.name,
                score=score.score,
                band=score.band,
                confidence=score.confidence,
                outstanding_amount=round(outstanding, 2),
                paid_invoice_count=sum(1 for r in buyer_rows if r.status == "PAID"),
                open_invoice_count=sum(1 for r in buyer_rows if r.status == "UNPAID"),
                insights=generate_insights(score),
            )
        )

        for r in buyer_rows:
            days_to_pay = (r.paid_date - r.acceptance_date).days if r.paid_date else None
            days_elapsed = (config.demo_as_of_date - r.acceptance_date).days if r.status == "UNPAID" else None
            payment_history.append(
                SupplierPaymentRow(
                    invoice_no=r.invoice_no,
                    buyer_name=buyer.name,
                    value=r.value,
                    status=r.status,
                    days_to_pay=days_to_pay,
                    days_elapsed=days_elapsed,
                    paid_date=r.paid_date.isoformat() if r.paid_date else None,
                )
            )

    buyer_summaries.sort(key=lambda b: b.outstanding_amount, reverse=True)
    payment_history.sort(key=lambda p: p.paid_date or "9999-99-99", reverse=True)

    return SupplierOverviewResponse(
        supplier_gstin=gstin,
        supplier_name=supplier.name,
        total_outstanding=round(total_outstanding, 2),
        total_paid_amount=round(total_paid_amount, 2),
        total_invoice_count=len(rows),
        buyers=buyer_summaries,
        payment_history=payment_history,
        monthly_received_trend=monthly_paid_trend(rows),
    )
