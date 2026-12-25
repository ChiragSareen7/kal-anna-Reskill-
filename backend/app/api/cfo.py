"""CFO Shield (Page 07) and the Early-Pay Simulator (Page 08)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import repo
from app.config import get_config
from app.core.tax import build_at_risk_alert, deferral_amount, early_pay_preview
from app.core.tax import due_date as compute_due_date
from app.db.models import InvoiceRow
from app.db.session import get_db
from app.schemas.api import AtRiskResponse, EarlyPayPreviewRequest, EarlyPayPreviewResponse
from app.schemas.domain import ScopeFlag

router = APIRouter(prefix="/api/cfo", tags=["cfo"])

DATA_QUALITY_BANNER = "Clock uses invoice date. Confirm acceptance dates for accurate results."


@router.get("/{gstin}/at-risk", response_model=AtRiskResponse)
def at_risk(gstin: str, session: Session = Depends(get_db)) -> AtRiskResponse:
    buyer = repo.get_buyer(session, gstin)
    if buyer is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown buyer GSTIN.", "details": []})

    config = get_config()
    udyam_records = repo.udyam_records_for_core(session)
    suppliers_by_gstin = {s.gstin: s for s in repo.list_suppliers(session)}
    unpaid = repo.unpaid_invoices_for_buyer(session, gstin)

    alerts = []
    for row in unpaid:
        supplier_row = suppliers_by_gstin.get(row.supplier_gstin)
        if supplier_row is None:
            continue
        invoice = repo.to_core_invoice(row)
        supplier = repo.supplier_row_to_core(supplier_row)
        alerts.append(
            build_at_risk_alert(
                invoice, supplier, supplier_row.name, udyam_records, config, acceptance_date_inferred=True
            )
        )

    included_total = sum(a.amount for a in alerts if a.scope_flag == ScopeFlag.INCLUDE)
    tax_rate_pct = config.current_tax_rate().rate_pct
    days_to_year_end = (config.year_end_date - config.demo_as_of_date).days

    return AtRiskResponse(
        buyer_gstin=gstin,
        as_of=config.demo_as_of_date.isoformat(),
        year_end_date=config.year_end_date.isoformat(),
        days_to_year_end=days_to_year_end,
        items=sorted(alerts, key=lambda a: a.days_left_to_due_date),
        total_at_risk_amount=round(included_total, 2),
        total_deferral_amount=round(deferral_amount(included_total, tax_rate_pct), 2),
        data_quality_banner=DATA_QUALITY_BANNER,
    )


@router.post("/early-pay/preview", response_model=EarlyPayPreviewResponse)
def early_pay(payload: EarlyPayPreviewRequest, session: Session = Depends(get_db)) -> EarlyPayPreviewResponse:
    config = get_config()
    suppliers_by_gstin = {s.gstin: s for s in repo.list_suppliers(session)}
    previews = []
    for invoice_no in payload.invoice_nos:
        row = session.get(InvoiceRow, invoice_no)
        if row is None:
            continue
        supplier_row = suppliers_by_gstin.get(row.supplier_gstin)
        if supplier_row is None:
            continue
        invoice = repo.to_core_invoice(row)
        due = compute_due_date(row.acceptance_date, supplier_row.agreed_days, supplier_row.written_contract)
        previews.append(
            early_pay_preview(invoice, due, row.value, config.demo_as_of_date, config)
        )

    total_net_benefit = round(sum(p.net_benefit for p in previews), 2)
    return EarlyPayPreviewResponse(previews=previews, total_net_benefit=total_net_benefit)
