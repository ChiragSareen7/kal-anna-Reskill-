"""Worked examples from the build plan, Section 7A / Section 10."""

import pytest

from app.core.quotes import buffer_pct, quote


def test_buffer_45_day_contract_worked_example() -> None:
    # baseline 45, median 84, excess 39, rate 15% -> buffer 1.63%, ~65,200 on 40L
    result = quote("45-day contract", value=40_00_000, rate=0.15, actual_days=84, baseline_days=45)
    assert result.excess_days == 39
    assert round(result.buffer_pct * 100, 2) == 1.63
    assert round(result.rupee_amount) == pytest.approx(65_200, abs=200)


def test_buffer_15_day_no_contract_worked_example() -> None:
    # baseline 15, median 84, excess 69, rate 15% -> buffer 2.92%, ~1,16,800 on 40L
    result = quote("No contract", value=40_00_000, rate=0.15, actual_days=84, baseline_days=15)
    assert result.excess_days == 69
    assert round(result.buffer_pct * 100, 2) == 2.92
    assert round(result.rupee_amount) == pytest.approx(1_16_800, abs=300)


def test_buffer_is_zero_when_paid_within_baseline() -> None:
    assert buffer_pct(rate=0.15, actual_days=30, baseline_days=45) == 0.0


def test_buffer_raises_when_undefined() -> None:
    with pytest.raises(ValueError):
        buffer_pct(rate=0.15, actual_days=100_000, baseline_days=1)
