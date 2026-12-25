"""Section 37(2)(g) / MSMED s.15-16 tax-risk engine (plan Section 7B-7D,
research guide Section 3). Pure functions: given invoices, suppliers, Udyam
history and config, compute due dates, scope flags, interest and the net
benefit of paying early. No figure here is ever described as "saved" or
"lost" — only "deferred" or a "timing cost", per the honesty rule.
"""

from __future__ import annotations

from datetime import date, timedelta

from pydantic import BaseModel

from app.core.udyam import classify_at
from app.schemas.config import AppConfig
from app.schemas.domain import (
    Activity,
    CFOTaxRiskAlert,
    Invoice,
    ScopeFlag,
    Supplier,
    UdyamCacheRecord,
)

NO_WRITTEN_CONTRACT_DAYS = 15


def due_date(acceptance_date: date, agreed_days: int, written_contract: bool) -> date:
    """MSMED Act s.15: 15 days with no written agreement, else the agreed
    number of days (never more than 45 — enforced by Supplier.agreed_days)."""
    days = agreed_days if written_contract else NO_WRITTEN_CONTRACT_DAYS
    return acceptance_date + timedelta(days=days)


def scope_flag_for(
    udyam_record: UdyamCacheRecord | None,
    activity: Activity,
    scope_rules_review: list[str],
    scope_rules_exclude: list[str],
) -> ScopeFlag:
    """Whether this invoice counts toward the s.37(2)(g) at-risk test.
    Activity-based REVIEW (trading) takes precedence because lawyers disagree
    on coverage (research guide Section 3.4); an unknown classification is
    also REVIEW rather than a silent include or exclude."""
    if activity.value in scope_rules_review:
        return ScopeFlag.REVIEW
    if udyam_record is None:
        return ScopeFlag.REVIEW
    if udyam_record.enterprise_type.value in scope_rules_exclude:
        return ScopeFlag.EXCLUDE
    return ScopeFlag.INCLUDE


def s16_interest(principal: float, bank_rate_pct: float, multiplier: int, days_late: int) -> float:
    """MSMED Act s.16: interest at `multiplier` x Bank Rate, compounded
    monthly, on `principal` for `days_late` days. Whole months compound;
    a partial month is charged pro-rata of one month's rate."""
    if days_late <= 0:
        return 0.0
    annual_rate = (bank_rate_pct / 100) * multiplier
    monthly_rate = annual_rate / 12
    whole_months, remainder_days = divmod(days_late, 30)
    grown_after_whole_months = principal * (1 + monthly_rate) ** whole_months
    partial_month_interest = grown_after_whole_months * monthly_rate * (remainder_days / 30)
    return (grown_after_whole_months - principal) + partial_month_interest


def deferral_amount(at_risk_total: float, tax_rate_pct: float) -> float:
    """The amount added back to taxable income this year — a deferral, not
    a loss. The deduction returns the year the invoice is actually paid."""
    return at_risk_total * (tax_rate_pct / 100)


class EarlyPayPreview(BaseModel):
    invoice_no: str
    avoided_timing_cost: float
    avoided_s16_interest: float
    financing_cost: float
    saas_fee: float
    net_benefit: float


def early_pay_preview(
    invoice: Invoice,
    due: date,
    amount: float,
    as_of: date,
    config: AppConfig,
) -> EarlyPayPreview:
    """Net benefit of paying `invoice` today instead of letting it ride.
    Can be negative; the UI must show that honestly (plan Section 7D).

    `avoided_s16_interest` deliberately projects only `assumed_further_delay_days`
    ahead (not all the way to year-end): "pay now" is compared against "stays
    unpaid a bit longer", not against "stays unpaid until year-end regardless".
    Projecting to year-end would make the avoided interest grow with however
    far away year-end happens to be, which would make a negative net benefit
    almost unreachable - the wrong kind of honesty for this simulator.
    """
    bank_rate_pct = config.current_bank_rate().rate_pct
    tax_rate_pct = config.current_tax_rate().rate_pct

    days_late_so_far = max(0, (as_of - due).days)
    days_late_if_delayed_further = days_late_so_far + config.assumed_further_delay_days
    interest_if_delayed_further = s16_interest(amount, bank_rate_pct, config.s16_multiplier, days_late_if_delayed_further)
    interest_already_accrued = s16_interest(amount, bank_rate_pct, config.s16_multiplier, days_late_so_far)
    avoided_s16_interest = max(0.0, interest_if_delayed_further - interest_already_accrued)

    deferral_if_unpaid = deferral_amount(amount, tax_rate_pct)
    avoided_timing_cost = (
        deferral_if_unpaid * config.borrowing_rate_default * (config.assumed_deferral_recovery_days / 365)
    )

    days_to_due = max(0, (due - as_of).days)
    financing_cost = amount * config.borrowing_rate_default * (days_to_due / 365)
    saas_fee = amount * config.saas_fee_pct

    net = avoided_timing_cost + avoided_s16_interest - (financing_cost + saas_fee)
    return EarlyPayPreview(
        invoice_no=invoice.invoice_no,
        avoided_timing_cost=round(avoided_timing_cost, 2),
        avoided_s16_interest=round(avoided_s16_interest, 2),
        financing_cost=round(financing_cost, 2),
        saas_fee=round(saas_fee, 2),
        net_benefit=round(net, 2),
    )


def build_at_risk_alert(
    invoice: Invoice,
    supplier: Supplier,
    supplier_name: str,
    udyam_records: list[UdyamCacheRecord],
    config: AppConfig,
    acceptance_date_inferred: bool = False,
) -> CFOTaxRiskAlert:
    due = due_date(invoice.acceptance_date, supplier.agreed_days, supplier.written_contract)
    udyam_record = classify_at(udyam_records, invoice.supplier_gstin, invoice.invoice_date)
    scope = scope_flag_for(
        udyam_record,
        supplier.activity,
        config.scope_rules.review,
        config.scope_rules.exclude,
    )
    as_of = config.demo_as_of_date
    return CFOTaxRiskAlert(
        invoice_no=invoice.invoice_no,
        supplier_name=supplier_name,
        udyam_type_on_txn_date=udyam_record.enterprise_type if udyam_record else supplier.udyam_type,
        activity=supplier.activity,
        amount=invoice.value,
        acceptance_date=invoice.acceptance_date,
        due_date=due,
        days_elapsed=(as_of - invoice.acceptance_date).days,
        days_left_to_due_date=(due - as_of).days,
        scope_flag=scope,
        acceptance_date_inferred=acceptance_date_inferred,
    )
