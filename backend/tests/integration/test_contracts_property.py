"""Property test: no extracted value appears in the output unless its own
source_text contains it. This is the core honesty guarantee of a
rule-based parser - every fact must be traceable to the exact sentence it
came from.

A few dict keys are genuinely *interpretive labels* the parser assigns
(e.g. payment_terms.value.trigger is normalised to "invoice"/"acceptance"/
"unspecified", penalties.value.capped/present are booleans) rather than
substrings lifted from the text - those are exempted by name, explicitly,
rather than silently. Every other value (names, dates, numbers, rates,
whole-sentence fields) must be a literal substring of its source_text.
"""

from __future__ import annotations

from pathlib import Path

import pytest

from app.config import get_contract_rules
from app.core.contracts.parse import parse_contract

REPO_ROOT = Path(__file__).resolve().parents[3]
FIXTURES_DIR = REPO_ROOT / "data" / "seed" / "contracts"
FIXTURE_NAMES = ["fixture_1_bad_terms", "fixture_2_fair_terms", "fixture_3_ambiguous_terms"]

# Dict keys whose value is an interpretive label/classification, not a
# literal substring the parser lifted from the text.
_LABEL_KEYS = {"trigger", "capped", "present"}

# Whole top-level fields whose value is itself a classification label
# ("unilateral" / "mutual_consent_required") rather than literal text.
_LABEL_FIELDS = {"price_change_clause"}


def _assert_traceable(value: object, source_text: str, path: str) -> None:
    if value is None or isinstance(value, bool):
        return
    if isinstance(value, str):
        assert value in source_text, f"{path}: {value!r} not found in source_text {source_text!r}"
    elif isinstance(value, int | float):
        plain = str(int(value)) if float(value).is_integer() else str(value)
        normalised_source = source_text.replace(",", "")
        assert plain in normalised_source, f"{path}: {plain!r} not found in source_text {source_text!r}"
    elif isinstance(value, dict):
        for key, sub_value in value.items():
            if key in _LABEL_KEYS:
                continue
            _assert_traceable(sub_value, source_text, f"{path}.{key}")
    elif isinstance(value, list):
        for i, item in enumerate(value):
            _assert_traceable(item, source_text, f"{path}[{i}]")


def _check_field_dict(field_dict: dict, path: str) -> None:
    if field_dict["confidence"] == "MISSING":
        assert field_dict["value"] is None, f"{path}: MISSING confidence but a value was set"
        return
    if path in _LABEL_FIELDS:
        return
    _assert_traceable(field_dict["value"], field_dict["source_text"], path)


@pytest.mark.parametrize("name", FIXTURE_NAMES)
def test_every_value_is_traceable_to_its_source_text(name: str) -> None:
    text = (FIXTURES_DIR / f"{name}.txt").read_text(encoding="utf-8")
    result = parse_contract(text, get_contract_rules())
    data = result.to_dict()

    single_fields = [
        "buyer_party", "supplier_party", "contract_date", "scope", "term", "price",
        "price_change_clause", "payment_terms", "interest_on_delay", "penalties",
        "delivery_timeline", "termination_notice", "governing_law", "dispute_resolution",
        "signatures_present",
    ]
    for field_name in single_fields:
        _check_field_dict(data[field_name], field_name)

    list_fields = ["supplier_obligations", "buyer_obligations", "requirements"]
    for field_name in list_fields:
        for i, item in enumerate(data[field_name]):
            _check_field_dict(item, f"{field_name}[{i}]")


def test_property_rejects_a_fabricated_value() -> None:
    """Sanity-check the checker itself: a value NOT in the source text
    must fail this property, so a future refactor can trust a green run."""
    with pytest.raises(AssertionError):
        _assert_traceable("Mars Colony Ltd", "Apex Auto OEM Ltd is the Buyer.", "fabricated_check")
