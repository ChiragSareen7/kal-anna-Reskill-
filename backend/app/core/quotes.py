"""Lateness-buffer pricing (plan Section 7A). Pure math, no I/O.

buffer% = c / (1 - c), where c = rate * excess_days / 365 and
excess_days = max(0, actual_days - baseline_days).
"""

from __future__ import annotations

from pydantic import BaseModel


class BufferResult(BaseModel):
    label: str
    baseline_days: int
    actual_days: float
    excess_days: float
    c: float
    buffer_pct: float
    rupee_amount: float


def excess_days(actual_days: float, baseline_days: int) -> float:
    return max(0.0, actual_days - baseline_days)


def buffer_pct(rate: float, actual_days: float, baseline_days: int) -> float:
    """Returns the buffer as a fraction (0.0163 == 1.63%), not a percentage."""
    excess = excess_days(actual_days, baseline_days)
    c = rate * excess / 365
    if c >= 1:
        raise ValueError("excess days too large for this rate: buffer would be undefined (c >= 1)")
    return c / (1 - c)


def quote(
    label: str,
    value: float,
    rate: float,
    actual_days: float,
    baseline_days: int,
) -> BufferResult:
    excess = excess_days(actual_days, baseline_days)
    c = rate * excess / 365
    pct = buffer_pct(rate, actual_days, baseline_days)
    return BufferResult(
        label=label,
        baseline_days=baseline_days,
        actual_days=actual_days,
        excess_days=excess,
        c=c,
        buffer_pct=pct,
        rupee_amount=value * pct,
    )


def three_quote_options(
    value: float,
    rate: float,
    baseline_days: int,
    median_days: float,
    p75_days: float,
    contract_baseline_days: int = 45,
) -> list[BufferResult]:
    """The three options shown on Page 05.

    1. Median: actual = median days-to-pay, at the supplier's current baseline
       (45 with a written contract, 15 without).
    2. P75 (prudent): actual = P75 days-to-pay, same baseline. Never quote
       below this if you want to avoid under-pricing (plan Section 3A).
    3. 45-day baseline: actual = median days-to-pay, but priced as if the
       supplier had a written 45-day contract — shows the upside of getting
       one, independent of the supplier's current baseline.
    """
    return [
        quote("Median", value, rate, median_days, baseline_days),
        quote("P75 (prudent)", value, rate, p75_days, baseline_days),
        quote("45-day baseline", value, rate, median_days, contract_baseline_days),
    ]
