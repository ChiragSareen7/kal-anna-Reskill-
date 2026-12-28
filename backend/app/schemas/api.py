"""Request/response shapes for the HTTP API. Every error response uses the
same envelope: {"error": {"code", "message", "details"}}."""

from __future__ import annotations

from pydantic import BaseModel, Field

from app.core.parsers import RowError
from app.core.quotes import BufferResult
from app.core.tax import EarlyPayPreview
from app.schemas.domain import BuyerScore, BuyerScoreConfidence, CFOTaxRiskAlert, ScopeFlag, ScoreBand


class ErrorDetail(BaseModel):
    code: str
    message: str
    details: list[str] = Field(default_factory=list)


class ErrorResponse(BaseModel):
    error: ErrorDetail


class UploadResult(BaseModel):
    accepted_row_count: int
    dropped_row_count: int
    errors: list[RowError]
    label: str  # e.g. "14 rows detected: NEFT, RTGS, IMPS"


class ReconcileRunResponse(BaseModel):
    match_count: int
    matched_invoice_count: int
    unmatched_count: int
    match_rate: float
    buyer_score: BuyerScore | None
    demo_stage: str


class UnmatchedQueueItem(BaseModel):
    txn_id: str
    ai_suggested_invoice_no: str | None
    ai_suggestion_text: str | None
    status: str


class MatchedRow(BaseModel):
    txn_id: str
    invoice_no: str
    supplier_name: str
    allocated_amount: float
    confidence: float
    method: str
    tds_pct_applied: float


class BufferQuoteRequest(BaseModel):
    value: float = Field(gt=0)
    rate: float = Field(gt=0, le=1)
    baseline_days: int = Field(gt=0, le=45)
    median_days: float = Field(ge=0)
    p75_days: float = Field(ge=0)


class BufferQuoteResponse(BaseModel):
    options: list[BufferResult]


class AtRiskResponse(BaseModel):
    buyer_gstin: str
    as_of: str
    year_end_date: str
    days_to_year_end: int
    items: list[CFOTaxRiskAlert]
    total_at_risk_amount: float
    total_deferral_amount: float
    data_quality_banner: str | None


class EarlyPayPreviewRequest(BaseModel):
    invoice_nos: list[str] = Field(min_length=1)


class EarlyPayPreviewResponse(BaseModel):
    previews: list[EarlyPayPreview]
    total_net_benefit: float


class PayoutRequest(BaseModel):
    invoice_nos: list[str] = Field(min_length=1)


class PayoutResponse(BaseModel):
    status: str
    message: str
    invoice_nos: list[str]
    total_amount: float


class HistogramBucket(BaseModel):
    label: str
    count: int


class BuyerScoreWithHistogram(BaseModel):
    score: BuyerScore
    histogram: list[HistogramBucket]
    insights: list[str] = Field(default_factory=list)


class MethodMetricsResponse(BaseModel):
    match_rate_overall: float
    match_rate_by_confidence: dict[str, float]
    score_params: dict
    legal_basis: dict[str, str]
    minimum_n: dict[str, int]
    data_as_of: str


class LeaderboardEntry(BaseModel):
    gstin: str
    name: str
    sector: str
    score: int
    band: ScoreBand
    confidence: BuyerScoreConfidence
    n_suppliers: int


class SupplierBuyerSummary(BaseModel):
    buyer_gstin: str
    buyer_name: str
    score: int
    band: ScoreBand
    confidence: BuyerScoreConfidence
    outstanding_amount: float
    paid_invoice_count: int
    open_invoice_count: int
    insights: list[str]


class SupplierPaymentRow(BaseModel):
    invoice_no: str
    buyer_name: str
    value: float
    status: str
    days_to_pay: int | None
    days_elapsed: int | None
    paid_date: str | None


class MonthlyAmount(BaseModel):
    month: str  # "2026-08"
    amount: float


class SupplierOverviewResponse(BaseModel):
    supplier_gstin: str
    supplier_name: str
    total_outstanding: float
    total_paid_amount: float
    total_invoice_count: int
    buyers: list[SupplierBuyerSummary]
    payment_history: list[SupplierPaymentRow]
    monthly_received_trend: list[MonthlyAmount] = Field(default_factory=list)


class BuyerSupplierSummary(BaseModel):
    supplier_gstin: str
    supplier_name: str
    udyam_type: str
    activity: str
    scope_flag: ScopeFlag
    total_paid: float
    total_outstanding: float
    invoice_count: int
    avg_days_to_pay: float | None
    last_payment_date: str | None


class BuyerOverviewResponse(BaseModel):
    buyer_gstin: str
    buyer_name: str
    total_paid_amount: float
    total_outstanding: float
    total_invoice_count: int
    total_deferral_amount: float
    total_s16_interest_accrued: float
    suppliers: list[BuyerSupplierSummary]
    monthly_paid_trend: list[MonthlyAmount] = Field(default_factory=list)
    scope_breakdown: dict[str, float] = Field(default_factory=dict)


class ActivityEvent(BaseModel):
    id: str
    kind: str
    text: str
    amount: float
    date: str
    days: int | None = None


class Notification(BaseModel):
    id: str
    severity: str  # info | warning | critical
    text: str


class DeductionRowOut(BaseModel):
    invoice_no: str
    buyer_gstin: str
    buyer_name: str
    expected_credit: float
    actual_credited: float
    shortfall: float
    deduction_class: str
    explanation: str


class DeductionBuyerTotal(BaseModel):
    buyer_gstin: str
    buyer_name: str
    total_deducted: float
    unexplained_total: float
    row_count: int


class DeductionClassTotal(BaseModel):
    deduction_class: str
    total_amount: float
    row_count: int


class DeductionsResponse(BaseModel):
    supplier_gstin: str
    supplier_name: str
    total_deducted: float
    unexplained_total: float
    buyers_with_unexplained_count: int
    by_buyer: list[DeductionBuyerTotal]
    by_class: list[DeductionClassTotal]
    rows: list[DeductionRowOut]


class ComplianceItemOut(BaseModel):
    id: str
    owner_gstin: str
    type: str
    title: str
    due_date: str
    document_ref: str | None
    done: bool
    status: str
    days_until_due: int


class ComplianceResponse(BaseModel):
    owner_gstin: str
    owner_name: str
    as_of: str
    due_soon_days: int
    items: list[ComplianceItemOut]
    next_due_item_id: str | None


class DisputeEventOut(BaseModel):
    timestamp: str
    actor: str
    type: str
    text: str
    attachment_ref: str | None


class DisputeSummary(BaseModel):
    id: str
    supplier_gstin: str
    buyer_gstin: str
    subject: str
    status: str
    days_open: int
    days_since_last_event: int
    event_count: int


class DisputeDetail(BaseModel):
    id: str
    supplier_gstin: str
    buyer_gstin: str
    subject: str
    status: str
    days_open: int
    days_since_last_event: int
    events: list[DisputeEventOut]


class NewDisputeEventRequest(BaseModel):
    timestamp: str
    actor: str
    type: str
    text: str
    attachment_ref: str | None = None


class ContractSummaryStats(BaseModel):
    high: int
    medium: int
    info: int


class ContractListItem(BaseModel):
    id: str
    filename: str
    uploaded_at: str
    buyer: str | None
    supplier: str | None
    contract_date: str | None
    term: str | None
    stats: ContractSummaryStats
    highest_severity: str


class ContractCorrectionRequest(BaseModel):
    field_name: str
    corrected_value: object
    note: str | None = None
