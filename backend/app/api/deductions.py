"""Deduction Tracker (Phase 2, Round 1): for every paid invoice where the
bank credited less than the invoice's face value, classifies the gap as
TDS-explained, credit-note-explained, narrated, or genuinely unexplained -
see app/core/deductions.py for the pure classification logic."""

from __future__ import annotations

import csv
import io

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app import repo
from app.config import get_config
from app.core.deductions import DeductionCandidate, DeductionClass, DeductionRow, compute_deductions
from app.db.session import get_db
from app.schemas.api import (
    DeductionBuyerTotal,
    DeductionClassTotal,
    DeductionRowOut,
    DeductionsResponse,
)

router = APIRouter(prefix="/api/deductions", tags=["deductions"])


def _build_candidates(session: Session, supplier_gstin: str) -> list[DeductionCandidate]:
    invoices = [row for row in repo.invoices_for_supplier(session, supplier_gstin) if row.status == "PAID"]
    buyer_names = {b.gstin: b.name for b in repo.list_buyers(session)}

    notes_by_invoice: dict[str, list] = {}
    for note in repo.credit_notes_for_supplier(session, supplier_gstin):
        notes_by_invoice.setdefault(note.against_invoice_no, []).append(note)

    candidates: list[DeductionCandidate] = []
    for row in invoices:
        actual = row.credited_amount if row.credited_amount is not None else row.value
        notes = notes_by_invoice.get(row.invoice_no, [])
        candidates.append(
            DeductionCandidate(
                invoice_no=row.invoice_no,
                buyer_gstin=row.buyer_gstin,
                buyer_name=buyer_names.get(row.buyer_gstin, "Unknown buyer"),
                supplier_gstin=row.supplier_gstin,
                expected_credit=row.value,
                actual_credited=actual,
                tds_pct_applied=row.tds_pct_applied,
                credit_note_refs=tuple(n.credit_note_no for n in notes),
                credit_note_total=sum(n.value for n in notes),
                narration=row.deduction_narration or "",
            )
        )
    return candidates


def _compute_rows(session: Session, supplier_gstin: str) -> list[DeductionRow]:
    config = get_config()
    candidates = _build_candidates(session, supplier_gstin)
    return compute_deductions(candidates, config.deductions.tolerance_amount, tuple(config.deductions.keywords))


@router.get("/{supplier_gstin}", response_model=DeductionsResponse)
def deductions_for_supplier(supplier_gstin: str, session: Session = Depends(get_db)) -> DeductionsResponse:
    supplier = repo.supplier_by_gstin(session, supplier_gstin)
    if supplier is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": "Unknown supplier GSTIN.", "details": []},
        )

    rows = _compute_rows(session, supplier_gstin)

    by_buyer: dict[str, dict] = {}
    by_class: dict[str, dict] = {}
    for r in rows:
        b = by_buyer.setdefault(
            r.buyer_gstin, {"buyer_name": r.buyer_name, "total_deducted": 0.0, "unexplained_total": 0.0, "row_count": 0}
        )
        b["total_deducted"] += r.shortfall
        b["row_count"] += 1
        if r.deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL:
            b["unexplained_total"] += r.shortfall

        c = by_class.setdefault(r.deduction_class.value, {"total_amount": 0.0, "row_count": 0})
        c["total_amount"] += r.shortfall
        c["row_count"] += 1

    buyer_totals = sorted(
        (
            DeductionBuyerTotal(
                buyer_gstin=gstin,
                buyer_name=b["buyer_name"],
                total_deducted=round(b["total_deducted"], 2),
                unexplained_total=round(b["unexplained_total"], 2),
                row_count=b["row_count"],
            )
            for gstin, b in by_buyer.items()
        ),
        key=lambda b: b.unexplained_total,
        reverse=True,
    )
    class_totals = [
        DeductionClassTotal(deduction_class=cls, total_amount=round(c["total_amount"], 2), row_count=c["row_count"])
        for cls, c in by_class.items()
    ]

    total_deducted = sum(r.shortfall for r in rows)
    unexplained_total = sum(r.shortfall for r in rows if r.deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL)
    buyers_with_unexplained = sum(1 for b in by_buyer.values() if b["unexplained_total"] > 0)

    return DeductionsResponse(
        supplier_gstin=supplier_gstin,
        supplier_name=supplier.name,
        total_deducted=round(total_deducted, 2),
        unexplained_total=round(unexplained_total, 2),
        buyers_with_unexplained_count=buyers_with_unexplained,
        by_buyer=buyer_totals,
        by_class=class_totals,
        rows=[
            DeductionRowOut(
                invoice_no=r.invoice_no,
                buyer_gstin=r.buyer_gstin,
                buyer_name=r.buyer_name,
                expected_credit=r.expected_credit,
                actual_credited=r.actual_credited,
                shortfall=r.shortfall,
                deduction_class=r.deduction_class.value,
                explanation=r.explanation,
            )
            for r in sorted(rows, key=lambda r: r.shortfall, reverse=True)
        ],
    )


def _csv_safe(value: str) -> str:
    """Prefix any cell that could be interpreted as a spreadsheet formula
    (CSV injection) with an apostrophe, per the audit checklist."""
    if value and value[0] in ("=", "+", "-", "@"):
        return f"'{value}"
    return value


@router.get("/{supplier_gstin}/export.csv")
def export_deductions_csv(supplier_gstin: str, session: Session = Depends(get_db)) -> Response:
    supplier = repo.supplier_by_gstin(session, supplier_gstin)
    if supplier is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": "Unknown supplier GSTIN.", "details": []},
        )

    rows = sorted(_compute_rows(session, supplier_gstin), key=lambda r: r.shortfall, reverse=True)

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(["invoice_no", "buyer_name", "expected_credit", "actual_credited", "shortfall", "deduction_class", "explanation"])
    for r in rows:
        writer.writerow(
            [
                _csv_safe(r.invoice_no),
                _csv_safe(r.buyer_name),
                f"{r.expected_credit:.2f}",
                f"{r.actual_credited:.2f}",
                f"{r.shortfall:.2f}",
                r.deduction_class.value,
                _csv_safe(r.explanation),
            ]
        )

    filename = f"deductions_{supplier_gstin}.csv"
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )
