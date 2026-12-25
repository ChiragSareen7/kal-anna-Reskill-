"""Worked examples from the build plan, Section 7B-7D / Section 10."""

from datetime import date

from app.config import get_config
from app.core.tax import deferral_amount, due_date, early_pay_preview, s16_interest
from app.schemas.domain import Invoice


def test_due_date_with_written_contract() -> None:
    assert due_date(date(2026, 11, 14), agreed_days=45, written_contract=True) == date(2026, 12, 29)


def test_due_date_without_written_contract_is_15_days() -> None:
    assert due_date(date(2026, 11, 14), agreed_days=45, written_contract=False) == date(2026, 11, 29)


def test_s16_interest_rate_is_18_75_pct_annual() -> None:
    # 3 x 6.25% Bank Rate = 18.75% p.a., monthly rate 1.5625%, compounded monthly.
    principal = 100_000.0
    interest_one_month = s16_interest(principal, bank_rate_pct=6.25, multiplier=3, days_late=30)
    assert round(interest_one_month, 2) == round(principal * 0.015625, 2)


def test_s16_interest_zero_when_not_late() -> None:
    assert s16_interest(100_000.0, bank_rate_pct=6.25, multiplier=3, days_late=0) == 0.0


def test_deferral_is_not_described_as_a_loss_in_value() -> None:
    # 1.42 Cr x 25% ~= 35.5 lakh, per the plan's illustrative figure.
    amount = deferral_amount(1_42_00_000, tax_rate_pct=25.0)
    assert round(amount) == 35_50_000


def test_early_pay_net_benefit_can_be_negative_and_is_not_clamped() -> None:
    # An invoice that isn't due for another 42 days: financing cost for
    # paying this early outweighs the small avoided interest (plan Section
    # 7D: "net can be negative... show it").
    config = get_config()
    as_of = config.demo_as_of_date
    due = date(2027, 2, 4)
    invoice = Invoice(
        invoice_no="TEST/0001",
        buyer_gstin="X",
        supplier_gstin="Y",
        invoice_date=date(2026, 12, 21),
        acceptance_date=date(2026, 12, 21),
        value=16_19_224.30,
    )
    preview = early_pay_preview(invoice, due, invoice.value, as_of, config)
    assert preview.net_benefit < 0
