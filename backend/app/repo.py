"""Data-access layer: translates between SQLAlchemy rows and the pure
domain/core types. This is the only place the API layer touches a session."""

from __future__ import annotations

from datetime import date

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.scoring import OpenTrail, PaidTrail
from app.db.models import (
    BuyerRow,
    ContractCorrectionRow,
    ContractRow,
    CreditNoteRow,
    DemoStateRow,
    DisputeEventRow,
    DisputeRow,
    InvoiceRow,
    SupplierRow,
    UdyamRecordRow,
    UnmatchedQueueRow,
)
from app.schemas.domain import (
    Activity,
    CreditNote,
    Invoice,
    Supplier,
    UdyamCacheRecord,
    UdyamType,
)


def get_buyer(session: Session, gstin: str) -> BuyerRow | None:
    return session.get(BuyerRow, gstin)


def list_buyers(session: Session) -> list[BuyerRow]:
    return list(session.scalars(select(BuyerRow)))


def list_suppliers(session: Session) -> list[SupplierRow]:
    return list(session.scalars(select(SupplierRow)))


def supplier_names_by_gstin(session: Session) -> dict[str, str]:
    return {s.gstin: s.name for s in list_suppliers(session)}


def supplier_by_gstin(session: Session, gstin: str) -> SupplierRow | None:
    return session.scalars(select(SupplierRow).where(SupplierRow.gstin == gstin)).first()


def get_demo_stage(session: Session) -> str:
    row = session.get(DemoStateRow, 1)
    return row.stage if row else "initial"


def set_demo_stage(session: Session, stage: str) -> None:
    row = session.get(DemoStateRow, 1)
    if row is None:
        row = DemoStateRow(id=1, stage=stage)
        session.add(row)
    else:
        row.stage = stage
    session.commit()


def udyam_records_for_core(session: Session) -> list[UdyamCacheRecord]:
    rows = session.scalars(select(UdyamRecordRow))
    return [
        UdyamCacheRecord(
            gstin=r.gstin,
            enterprise_type=UdyamType(r.enterprise_type),
            activity=Activity(r.activity),
            nic_2digit=r.nic_2digit,
            classification_year=r.classification_year,
            valid_from=r.valid_from,
            valid_to=r.valid_to,
            surrendered=r.surrendered,
        )
        for r in rows
    ]


def unpaid_invoices_for_buyer(session: Session, buyer_gstin: str) -> list[InvoiceRow]:
    stmt = select(InvoiceRow).where(InvoiceRow.buyer_gstin == buyer_gstin, InvoiceRow.status == "UNPAID")
    return list(session.scalars(stmt))


def credit_notes_for_buyer(session: Session, buyer_gstin: str) -> list[CreditNoteRow]:
    return list(session.scalars(select(CreditNoteRow).where(CreditNoteRow.buyer_gstin == buyer_gstin)))


def credit_notes_for_supplier(session: Session, supplier_gstin: str) -> list[CreditNoteRow]:
    return list(session.scalars(select(CreditNoteRow).where(CreditNoteRow.supplier_gstin == supplier_gstin)))


def to_core_invoice(row: InvoiceRow) -> Invoice:
    return Invoice(
        invoice_no=row.invoice_no,
        buyer_gstin=row.buyer_gstin,
        supplier_gstin=row.supplier_gstin,
        invoice_date=row.invoice_date,
        acceptance_date=row.acceptance_date,
        value=row.value,
    )


def to_core_credit_note(row: CreditNoteRow) -> CreditNote:
    return CreditNote(
        credit_note_no=row.credit_note_no,
        against_invoice_no=row.against_invoice_no,
        buyer_gstin=row.buyer_gstin,
        supplier_gstin=row.supplier_gstin,
        note_date=row.note_date,
        value=row.value,
    )


def supplier_row_to_core(row: SupplierRow) -> Supplier:
    return Supplier(
        supplier_id=row.supplier_id,
        gstin=row.gstin,
        name=row.name,
        udyam_type=UdyamType(row.udyam_type),
        activity=Activity(row.activity),
        agreed_days=row.agreed_days,
        written_contract=row.written_contract,
    )


def scoring_trails(session: Session, buyer_gstin: str, as_of: date, include_all_suppliers: bool) -> tuple[list[PaidTrail], list[OpenTrail]]:
    """Builds the (paid, open) trail lists compute_score needs, filtered by
    the demo's current visibility stage - the mechanism behind "the score
    moves live" (see docs/BUILD_NOTES.md #15)."""
    suppliers = list_suppliers(session)
    visible_gstins = {s.gstin for s in suppliers if include_all_suppliers or s.initially_visible}

    stmt = select(InvoiceRow).where(InvoiceRow.buyer_gstin == buyer_gstin, InvoiceRow.supplier_gstin.in_(visible_gstins))
    rows = session.scalars(stmt)

    paid: list[PaidTrail] = []
    open_: list[OpenTrail] = []
    for row in rows:
        if row.status == "PAID" and row.paid_date is not None:
            days_to_pay = (row.paid_date - row.acceptance_date).days
            paid.append(PaidTrail(row.supplier_gstin, row.value, days_to_pay, row.paid_date))
        elif row.status == "UNPAID":
            days_elapsed = (as_of - row.acceptance_date).days
            open_.append(OpenTrail(row.supplier_gstin, row.value, days_elapsed))
    return paid, open_


def unmatched_queue(session: Session, status: str | None = None) -> list[UnmatchedQueueRow]:
    stmt = select(UnmatchedQueueRow)
    if status:
        stmt = stmt.where(UnmatchedQueueRow.status == status)
    return list(session.scalars(stmt))


def invoices_for_supplier(session: Session, supplier_gstin: str) -> list[InvoiceRow]:
    """Every invoice this supplier has raised, across every buyer - the
    data behind the multi-buyer Supplier Control Center."""
    stmt = select(InvoiceRow).where(InvoiceRow.supplier_gstin == supplier_gstin)
    return list(session.scalars(stmt))


def all_invoices_for_buyer(session: Session, buyer_gstin: str) -> list[InvoiceRow]:
    """Every invoice this buyer has received, across every supplier (paid
    and unpaid) - the data behind the Buyer Center."""
    stmt = select(InvoiceRow).where(InvoiceRow.buyer_gstin == buyer_gstin)
    return list(session.scalars(stmt))


def recent_paid_invoices(session: Session, limit: int = 25) -> list[InvoiceRow]:
    """Most-recently-paid invoices across every buyer and supplier, for the
    live activity feed. Real data (actual paid_date values), not randomised."""
    stmt = (
        select(InvoiceRow)
        .where(InvoiceRow.status == "PAID", InvoiceRow.paid_date.is_not(None))
        .order_by(InvoiceRow.paid_date.desc())
        .limit(limit)
    )
    return list(session.scalars(stmt))


def all_unpaid_invoices(session: Session) -> list[InvoiceRow]:
    """Unpaid invoices across every buyer - used for notifications (overdue
    alerts) without needing a buyer_gstin filter."""
    return list(session.scalars(select(InvoiceRow).where(InvoiceRow.status == "UNPAID")))


def disputes_for_gstin(session: Session, gstin: str) -> list[DisputeRow]:
    """Every dispute where this GSTIN is either the supplier or the buyer."""
    stmt = select(DisputeRow).where((DisputeRow.supplier_gstin == gstin) | (DisputeRow.buyer_gstin == gstin))
    return list(session.scalars(stmt))


def get_dispute(session: Session, dispute_id: str) -> DisputeRow | None:
    return session.get(DisputeRow, dispute_id)


def events_for_dispute(session: Session, dispute_id: str) -> list[DisputeEventRow]:
    stmt = select(DisputeEventRow).where(DisputeEventRow.dispute_id == dispute_id).order_by(DisputeEventRow.timestamp)
    return list(session.scalars(stmt))


def contracts_for_gstin(session: Session, gstin: str) -> list[ContractRow]:
    stmt = select(ContractRow).where(ContractRow.owner_gstin == gstin).order_by(ContractRow.uploaded_at.desc())
    return list(session.scalars(stmt))


def get_contract(session: Session, contract_id: str) -> ContractRow | None:
    return session.get(ContractRow, contract_id)


def corrections_for_contract(session: Session, contract_id: str) -> list[ContractCorrectionRow]:
    stmt = (
        select(ContractCorrectionRow)
        .where(ContractCorrectionRow.contract_id == contract_id)
        .order_by(ContractCorrectionRow.created_at)
    )
    return list(session.scalars(stmt))
