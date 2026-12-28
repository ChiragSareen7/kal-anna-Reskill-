"""Targeted rule tests, not full fixtures: the 45-day statutory boundary,
and two edge cases the brief calls out explicitly as not covered by the
three main fixtures."""

from __future__ import annotations

from app.config import get_contract_rules
from app.core.contracts.parse import parse_contract

RULES = get_contract_rules()

_HEADER = (
    "SUPPLY AGREEMENT\n\n1. PARTIES\nThis Agreement is made on 1 April 2026 between "
    'Apex Auto OEM Ltd ("Buyer") and Test Supplier Co ("Supplier").\n\n'
)


def _parse(payment_clause: str):
    text = _HEADER + f"2. PAYMENT TERMS\n{payment_clause}\n"
    return parse_contract(text, RULES)


def test_exactly_45_days_does_not_flag_the_statutory_cap() -> None:
    result = _parse("Buyer shall pay Supplier within 45 days from the date of acceptance.")
    assert result.payment_terms.value == {"days": 45, "trigger": "acceptance"}
    assert not any(f.code == "PAYMENT_ABOVE_STATUTORY_CAP" for f in result.flags)


def test_46_days_is_flagged() -> None:
    result = _parse("Buyer shall pay Supplier within 46 days from the date of acceptance.")
    assert result.payment_terms.value == {"days": 46, "trigger": "acceptance"}
    assert any(f.code == "PAYMENT_ABOVE_STATUTORY_CAP" for f in result.flags)


def test_forty_six_spelled_with_digit_confirmation_is_flagged() -> None:
    result = _parse("Buyer shall pay Supplier within forty-six (46) days from the date of acceptance.")
    assert result.payment_terms.value == {"days": 46, "trigger": "acceptance"}
    assert any(f.code == "PAYMENT_ABOVE_STATUTORY_CAP" for f in result.flags)


def test_sixty_spelled_with_digit_confirmation_parses_correctly() -> None:
    result = _parse("Buyer shall pay Supplier within sixty (60) days from the date of invoice.")
    assert result.payment_terms.value == {"days": 60, "trigger": "invoice"}


def test_contract_with_no_payment_clause_returns_missing() -> None:
    text = _HEADER + "2. GOVERNING LAW\nThis Agreement shall be governed by the laws of India.\n"
    result = parse_contract(text, RULES)
    assert result.payment_terms.value is None
    assert result.payment_terms.confidence.value == "MISSING"
    assert not any(f.code == "PAYMENT_ABOVE_STATUTORY_CAP" for f in result.flags)


def test_supplier_defined_twice_is_flagged_not_guessed() -> None:
    text = (
        "SUPPLY AGREEMENT\n\n"
        "1. PARTIES\n"
        "This Agreement is made between Apex Auto OEM Ltd (\"Buyer\") and Shree Precision Auto (\"Supplier\").\n\n"
        "2. SUBCONTRACTING\n"
        "Shree Precision Auto may subcontract part of the work to Noida Gears & Forgings (\"Supplier\") with the Buyer's written consent.\n"
    )
    result = parse_contract(text, RULES)
    assert result.supplier_party.value is None
    assert result.supplier_party.confidence.value == "LOW"
    assert any(f.code == "TERM_UNDEFINED" for f in result.flags)
