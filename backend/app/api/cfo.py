"""CFO Shield (Page 07) and the Early-Pay Simulator (Page 08)."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import repo
from app.analytics import average_days_to_pay, latest_payment_date, monthly_paid_trend
from app.config import get_config
from app.core.tax import build_at_risk_alert, deferral_amount, early_pay_preview, s16_interest, scope_flag_for
from app.core.tax import due_date as compute_due_date
from app.core.udyam import classify_at
from app.db.models import InvoiceRow
from app.db.session import get_db
from app.schemas.api import AtRiskResponse, BuyerOverviewResponse, BuyerSupplierSummary, EarlyPayPreviewRequest, EarlyPayPreviewResponse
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


@router.get("/{gstin}/overview", response_model=BuyerOverviewResponse)
def overview(gstin: str, session: Session = Depends(get_db)) -> BuyerOverviewResponse:
    """The Buyer Center: every supplier this buyer purchases from, what's
    happening with each one, and the tax-deferral totals behind it - the
    buyer-side counterpart to the Supplier Control Center."""
    buyer = repo.get_buyer(session, gstin)
    if buyer is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown buyer GSTIN.", "details": []})

    config = get_config()
    as_of = config.demo_as_of_date
    bank_rate_pct = config.current_bank_rate().rate_pct
    tax_rate_pct = config.current_tax_rate().rate_pct
    udyam_records = repo.udyam_records_for_core(session)
    suppliers_by_gstin = {s.gstin: s for s in repo.list_suppliers(session)}

    rows = repo.all_invoices_for_buyer(session, gstin)
    by_supplier: dict[str, list[InvoiceRow]] = {}
    for row in rows:
        by_supplier.setdefault(row.supplier_gstin, []).append(row)

    supplier_summaries: list[BuyerSupplierSummary] = []
    scope_breakdown: dict[str, float] = {}
    total_deferral_base = 0.0
    total_s16_interest = 0.0

    for supplier_gstin, supplier_rows in by_supplier.items():
        supplier_row = suppliers_by_gstin.get(supplier_gstin)
        if supplier_row is None:
            continue
        latest_invoice = max(supplier_rows, key=lambda r: r.invoice_date)
        udyam_record = classify_at(udyam_records, supplier_gstin, latest_invoice.invoice_date)
        activity = repo.supplier_row_to_core(supplier_row).activity
        scope = scope_flag_for(udyam_record, activity, config.scope_rules.review, config.scope_rules.exclude)

        outstanding = sum(r.value for r in supplier_rows if r.status == "UNPAID")
        paid_amount = sum(r.value for r in supplier_rows if r.status == "PAID")

        scope_breakdown[scope.value] = scope_breakdown.get(scope.value, 0.0) + outstanding

        if scope.value == "INCLUDE":
            for r in supplier_rows:
                if r.status != "UNPAID":
                    continue
                due = compute_due_date(r.acceptance_date, supplier_row.agreed_days, supplier_row.written_contract)
                days_overdue = (as_of - due).days
                total_deferral_base += r.value
                if days_overdue > 0:
                    total_s16_interest += s16_interest(r.value, bank_rate_pct, config.s16_multiplier, days_overdue)

        supplier_summaries.append(
            BuyerSupplierSummary(
                supplier_gstin=supplier_gstin,
                supplier_name=supplier_row.name,
                udyam_type=supplier_row.udyam_type,
                activity=supplier_row.activity,
                scope_flag=scope,
                total_paid=round(paid_amount, 2),
                total_outstanding=round(outstanding, 2),
                invoice_count=len(supplier_rows),
                avg_days_to_pay=average_days_to_pay(supplier_rows),
                last_payment_date=(lp.isoformat() if (lp := latest_payment_date(supplier_rows)) else None),
            )
        )

    supplier_summaries.sort(key=lambda s: s.total_outstanding, reverse=True)

    return BuyerOverviewResponse(
        buyer_gstin=gstin,
        buyer_name=buyer.name,
        total_paid_amount=round(sum(r.value for r in rows if r.status == "PAID"), 2),
        total_outstanding=round(sum(r.value for r in rows if r.status == "UNPAID"), 2),
        total_invoice_count=len(rows),
        total_deferral_amount=round(deferral_amount(total_deferral_base, tax_rate_pct), 2),
        total_s16_interest_accrued=round(total_s16_interest, 2),
        suppliers=supplier_summaries,
        monthly_paid_trend=monthly_paid_trend(rows),
        scope_breakdown={k: round(v, 2) for k, v in scope_breakdown.items()},
    )
