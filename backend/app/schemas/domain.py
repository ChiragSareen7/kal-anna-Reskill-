"""Core domain models shared by the engines, the DB layer and the API.

All demo data represented by these models is fictional (see docs/BUILD_NOTES.md).
"""

from __future__ import annotations

from datetime import date
from enum import StrEnum

from pydantic import BaseModel, Field


class UdyamType(StrEnum):
    MICRO = "MICRO"
    SMALL = "SMALL"
    MEDIUM = "MEDIUM"


class Activity(StrEnum):
    MANUFACTURING = "MANUFACTURING"
    SERVICES = "SERVICES"
    TRADING = "TRADING"


class ScopeFlag(StrEnum):
    INCLUDE = "INCLUDE"
    REVIEW = "REVIEW"
    EXCLUDE = "EXCLUDE"


class MatchMethod(StrEnum):
    EXACT_REF = "EXACT_REF"
    EXACT_AMOUNT_TDS = "EXACT_AMOUNT_TDS"
    SUBSET_SUM = "SUBSET_SUM"
    PARTIAL = "PARTIAL"
    CREDIT_NOTE_NET = "CREDIT_NOTE_NET"
    FUZZY = "FUZZY"


class BankMode(StrEnum):
    NEFT = "NEFT"
    RTGS = "RTGS"
    IMPS = "IMPS"
    UNKNOWN = "UNKNOWN"


class Buyer(BaseModel):
    gstin: str
    name: str
    location: str
    sector: str
    is_fictional: bool = True


class Supplier(BaseModel):
    supplier_id: str
    gstin: str
    name: str
    udyam_type: UdyamType
    activity: Activity
    agreed_days: int = Field(gt=0, le=45)
    written_contract: bool


class Invoice(BaseModel):
    """One supplier invoice to the buyer. Dates are calendar dates, not datetimes."""

    invoice_no: str
    buyer_gstin: str
    supplier_gstin: str
    invoice_date: date
    acceptance_date: date
    value: float = Field(gt=0)
    tds_pct_expected: float = Field(default=0.0, ge=0, le=1)


class CreditNote(BaseModel):
    credit_note_no: str
    against_invoice_no: str
    buyer_gstin: str
    supplier_gstin: str
    note_date: date
    value: float = Field(gt=0)


class BankTransaction(BaseModel):
    """One row of a bank statement CSV, after parsing."""

    txn_id: str
    value_date: date
    narration: str
    debit: float = Field(ge=0)
    credit: float = Field(ge=0)
    balance: float
    mode: BankMode
    utr: str | None = None
    counterparty_guess: str | None = None
    referenced_invoice_nos: list[str] = Field(default_factory=list)


class MatchResult(BaseModel):
    """One confirmed or candidate link between bank money and invoice value."""

    txn_id: str
    invoice_no: str
    allocated_amount: float = Field(ge=0)
    tds_pct_applied: float = Field(default=0.0, ge=0, le=1)
    confidence: float = Field(ge=0, le=1)
    method: MatchMethod
    ai_suggested: bool = False
    confirmed: bool = True


class UnmatchedBankRow(BaseModel):
    txn_id: str
    ai_suggested_invoice_no: str | None = None
    ai_suggestion_text: str | None = None


class UdyamCacheRecord(BaseModel):
    gstin: str
    enterprise_type: UdyamType
    activity: Activity
    nic_2digit: str
    classification_year: int
    valid_from: date
    valid_to: date | None = None
    surrendered: bool = False


class BuyerScoreConfidence(StrEnum):
    PROVISIONAL = "PROVISIONAL"
    ESTABLISHED = "ESTABLISHED"


class ScoreBand(StrEnum):
    PROMPT_PAYER = "PROMPT_PAYER"
    MODERATE_RISK = "MODERATE_RISK"
    HIGH_DELAY_RISK = "HIGH_DELAY_RISK"


class BuyerScore(BaseModel):
    buyer_gstin: str
    buyer_name: str
    score: int = Field(ge=300, le=900)
    band: ScoreBand
    confidence: BuyerScoreConfidence
    n_suppliers: int = Field(ge=0)
    n_invoices: int = Field(ge=0)
    median_days: float | None = None
    p75_days: float | None = None
    pct_within_45: float | None = None
    trend_90d_days: float | None = None
    as_of: date
    methodology_version: str


class CFOTaxRiskAlert(BaseModel):
    invoice_no: str
    supplier_name: str
    udyam_type_on_txn_date: UdyamType
    activity: Activity
    amount: float
    acceptance_date: date
    due_date: date
    days_elapsed: int
    days_left_to_due_date: int
    scope_flag: ScopeFlag
    acceptance_date_inferred: bool = False
