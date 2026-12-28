"""Golden-file tests for the Contract Parser: each fixture's full JSON
output (every field, its confidence, and every flag) is pinned against a
committed snapshot. If a rule change alters the output, one of these
assertions fails and the golden file must be regenerated and reviewed
deliberately - never silently."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from app.config import get_contract_rules
from app.core.contracts.parse import parse_contract

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURES_DIR = REPO_ROOT / "data" / "seed" / "contracts"
GOLDEN_DIR = Path(__file__).resolve().parents[1] / "golden" / "contracts"

FIXTURE_NAMES = ["fixture_1_bad_terms", "fixture_2_fair_terms", "fixture_3_ambiguous_terms"]


@pytest.mark.parametrize("name", FIXTURE_NAMES)
def test_fixture_matches_golden_file(name: str) -> None:
    text = (FIXTURES_DIR / f"{name}.txt").read_text(encoding="utf-8")
    rules = get_contract_rules()
    result = parse_contract(text, rules)
    actual = result.to_dict()
    expected = json.loads((GOLDEN_DIR / f"{name}.json").read_text(encoding="utf-8"))
    assert actual == expected


def test_fixture_1_has_exactly_four_flags() -> None:
    text = (FIXTURES_DIR / "fixture_1_bad_terms.txt").read_text(encoding="utf-8")
    result = parse_contract(text, get_contract_rules())
    assert len(result.flags) == 4
    codes = {f.code for f in result.flags}
    assert codes == {
        "PAYMENT_ABOVE_STATUTORY_CAP",
        "PENALTY_UNCAPPED",
        "UNILATERAL_PRICE_CHANGE",
        "SIGNATURE_MISSING",
    }
    assert all(f.severity.value == "HIGH" for f in result.flags)


def test_fixture_2_has_zero_high_flags() -> None:
    text = (FIXTURES_DIR / "fixture_2_fair_terms.txt").read_text(encoding="utf-8")
    result = parse_contract(text, get_contract_rules())
    high_flags = [f for f in result.flags if f.severity.value == "HIGH"]
    assert high_flags == []


def test_fixture_3_has_low_confidence_payment_terms_and_a_check_manually_flag() -> None:
    text = (FIXTURES_DIR / "fixture_3_ambiguous_terms.txt").read_text(encoding="utf-8")
    result = parse_contract(text, get_contract_rules())
    assert result.payment_terms.confidence.value == "LOW"
    ambiguous_flags = [f for f in result.flags if f.code == "PAYMENT_TERMS_AMBIGUOUS"]
    assert len(ambiguous_flags) == 1
    assert "check manually" in ambiguous_flags[0].message.lower()
