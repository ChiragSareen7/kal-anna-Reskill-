"""SQLAlchemy 2.0 models for demo.db. This is the only place invoice/match
state is persisted; app.core stays pure and never touches a session."""

from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Float, ForeignKey, String
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


class Base(DeclarativeBase):
    pass


class BuyerRow(Base):
    __tablename__ = "buyers"

    gstin: Mapped[str] = mapped_column(String, primary_key=True)
    name: Mapped[str] = mapped_column(String)
    location: Mapped[str] = mapped_column(String)
    sector: Mapped[str] = mapped_column(String)


class SupplierRow(Base):
    __tablename__ = "suppliers"

    supplier_id: Mapped[str] = mapped_column(String, primary_key=True)
    gstin: Mapped[str] = mapped_column(String, unique=True)
    name: Mapped[str] = mapped_column(String)
    udyam_type: Mapped[str] = mapped_column(String)
    activity: Mapped[str] = mapped_column(String)
    agreed_days: Mapped[int] = mapped_column()
    written_contract: Mapped[bool] = mapped_column()
    initially_visible: Mapped[bool] = mapped_column(default=False)


class InvoiceRow(Base):
    __tablename__ = "invoices"

    invoice_no: Mapped[str] = mapped_column(String, primary_key=True)
    buyer_gstin: Mapped[str] = mapped_column(String, ForeignKey("buyers.gstin"))
    supplier_gstin: Mapped[str] = mapped_column(String, ForeignKey("suppliers.gstin"))
    invoice_date: Mapped[date] = mapped_column()
    acceptance_date: Mapped[date] = mapped_column()
    acceptance_date_inferred: Mapped[bool] = mapped_column(default=False)
    value: Mapped[float] = mapped_column(Float)
    status: Mapped[str] = mapped_column(String)  # PAID | UNPAID
    paid_date: Mapped[date | None] = mapped_column(nullable=True)
    tds_pct_applied: Mapped[float] = mapped_column(Float, default=0.0)
    confidence: Mapped[float] = mapped_column(Float, default=1.0)
    method: Mapped[str] = mapped_column(String, default="HISTORICAL")
    # Deduction Tracker (Phase 2, Round 1): the real bank cash credited
    # against this invoice, when it differs from `value`. Nullable and
    # additive - None means "no shortfall on record", and every existing
    # total (total_paid_amount, etc.) keeps reading `value`/`status`
    # exactly as before, unaffected by this column.
    credited_amount: Mapped[float | None] = mapped_column(Float, nullable=True)
    deduction_narration: Mapped[str | None] = mapped_column(String, nullable=True)
    source_batch: Mapped[str] = mapped_column(String, default="seed")  # seed | live_upload | simulated_payout
    matched_txn_id: Mapped[str | None] = mapped_column(nullable=True)


class CreditNoteRow(Base):
    __tablename__ = "credit_notes"

    credit_note_no: Mapped[str] = mapped_column(String, primary_key=True)
    against_invoice_no: Mapped[str] = mapped_column(String, ForeignKey("invoices.invoice_no"))
    buyer_gstin: Mapped[str] = mapped_column(String)
    supplier_gstin: Mapped[str] = mapped_column(String)
    note_date: Mapped[date] = mapped_column()
    value: Mapped[float] = mapped_column(Float)


class UdyamRecordRow(Base):
    __tablename__ = "udyam_records"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    gstin: Mapped[str] = mapped_column(String)
    enterprise_type: Mapped[str] = mapped_column(String)
    activity: Mapped[str] = mapped_column(String)
    nic_2digit: Mapped[str] = mapped_column(String)
    classification_year: Mapped[int] = mapped_column()
    valid_from: Mapped[date] = mapped_column()
    valid_to: Mapped[date | None] = mapped_column(nullable=True)
    surrendered: Mapped[bool] = mapped_column(default=False)


class DemoStateRow(Base):
    """One singleton row tracking where the live demo currently is."""

    __tablename__ = "demo_state"

    id: Mapped[int] = mapped_column(primary_key=True, default=1)
    stage: Mapped[str] = mapped_column(String, default="initial")  # initial | established


class ComplianceItemRow(Base):
    """A fixed compliance obligation (Udyam, a GST return, a certification
    renewal, ...) owned by a buyer or supplier GSTIN. Status is never stored
    here - it's computed on read from `due_date`/`done` against the frozen
    demo_as_of_date (app/core/compliance.py)."""

    __tablename__ = "compliance_items"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    owner_gstin: Mapped[str] = mapped_column(String)
    type: Mapped[str] = mapped_column(String)
    title: Mapped[str] = mapped_column(String)
    due_date: Mapped[date] = mapped_column()
    document_ref: Mapped[str | None] = mapped_column(nullable=True)
    done: Mapped[bool] = mapped_column(default=False)


class DisputeRow(Base):
    """A shared dispute timeline between one buyer and one supplier. Status
    is never stored - it's computed on read from the event list against the
    frozen demo_as_of_date (app/core/disputes.py)."""

    __tablename__ = "disputes"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    supplier_gstin: Mapped[str] = mapped_column(String)
    buyer_gstin: Mapped[str] = mapped_column(String)
    subject: Mapped[str] = mapped_column(String)


class DisputeEventRow(Base):
    """One event on a dispute's shared timeline. `text` is free-form input
    from either party, stored and returned as plain, unescaped text - the
    React frontend escapes it once at render time (see app/api/disputes.py);
    an earlier server-side escape step was removed because it double-
    encoded entities against React's own escaping."""

    __tablename__ = "dispute_events"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    dispute_id: Mapped[str] = mapped_column(String, ForeignKey("disputes.id"))
    timestamp: Mapped[datetime] = mapped_column()
    actor: Mapped[str] = mapped_column(String)
    type: Mapped[str] = mapped_column(String)
    text: Mapped[str] = mapped_column(String)
    attachment_ref: Mapped[str | None] = mapped_column(nullable=True)


class ContractRow(Base):
    """One uploaded contract: the raw text it was parsed from and the full
    extraction result, serialised as JSON. The parser's own output is
    never overwritten - see ContractCorrectionRow for user corrections,
    stored separately and always shown alongside, never replacing it."""

    __tablename__ = "contracts"

    id: Mapped[str] = mapped_column(String, primary_key=True)
    owner_gstin: Mapped[str] = mapped_column(String)
    filename: Mapped[str] = mapped_column(String)
    uploaded_at: Mapped[datetime] = mapped_column()
    raw_text: Mapped[str] = mapped_column(String)
    extraction_json: Mapped[str] = mapped_column(String)


class ContractCorrectionRow(Base):
    """A user's correction to one field of a parsed contract. Additive
    only - the parser's own ContractRow.extraction_json is never touched."""

    __tablename__ = "contract_corrections"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    contract_id: Mapped[str] = mapped_column(String, ForeignKey("contracts.id"))
    field_name: Mapped[str] = mapped_column(String)
    corrected_value: Mapped[str] = mapped_column(String)
    note: Mapped[str | None] = mapped_column(nullable=True)
    created_at: Mapped[datetime] = mapped_column()


class UnmatchedQueueRow(Base):
    """Fuzzy-only rows from the most recent reconciliation run, pending
    supplier confirm/reject (Page 03's unmatched queue)."""

    __tablename__ = "unmatched_queue"

    txn_id: Mapped[str] = mapped_column(String, primary_key=True)
    value_date: Mapped[date] = mapped_column()
    credit: Mapped[float] = mapped_column(Float)
    ai_suggested_invoice_no: Mapped[str | None] = mapped_column(nullable=True)
    ai_suggestion_text: Mapped[str | None] = mapped_column(nullable=True)
    status: Mapped[str] = mapped_column(String, default="PENDING")  # PENDING | CONFIRMED | REJECTED
