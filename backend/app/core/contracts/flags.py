"""Turns an extraction into plain-language flags. Wording and severity
live entirely in config/contract_rules.json - this module only decides
*when* each flag fires, never what it says."""

from __future__ import annotations

from typing import Any

from app.core.contracts.extractors.parties import has_duplicate_definition
from app.core.contracts.types import Confidence, ExtractedField, Flag, FlagSeverity, Sentence


def _make_flag(code: str, rules: dict[str, Any], clause_ref: str = "", source_text: str = "") -> Flag:
    spec = rules["flags"][code]
    return Flag(
        code=code,
        severity=FlagSeverity(spec["severity"]),
        message=spec["message"],
        clause_ref=clause_ref,
        source_text=source_text,
    )


def build_flags(
    *,
    sentences: list[Sentence],
    rules: dict[str, Any],
    buyer_party: ExtractedField,
    supplier_party: ExtractedField,
    payment_terms: ExtractedField,
    interest_on_delay: ExtractedField,
    penalties: ExtractedField,
    price_change_clause: ExtractedField,
    signatures_present: ExtractedField,
    requirements: list[ExtractedField],
) -> list[Flag]:
    flags: list[Flag] = []
    statutory_cap_days = rules["statutory"]["mse_payment_cap_days"]

    if payment_terms.confidence != Confidence.MISSING:
        days = payment_terms.value["days"]
        trigger = payment_terms.value["trigger"]

        if days > statutory_cap_days:
            flags.append(_make_flag("PAYMENT_ABOVE_STATUTORY_CAP", rules, payment_terms.clause_ref, payment_terms.source_text))
        elif trigger == "invoice":
            # Only surfaced when the day-count itself looks compliant -
            # otherwise PAYMENT_ABOVE_STATUTORY_CAP above already covers
            # the same clause and a second flag would just be noise.
            flags.append(_make_flag("PAYMENT_TRIGGER_NOT_ACCEPTANCE", rules, payment_terms.clause_ref, payment_terms.source_text))

        if payment_terms.confidence == Confidence.LOW:
            flags.append(_make_flag("PAYMENT_TERMS_AMBIGUOUS", rules, payment_terms.clause_ref, payment_terms.source_text))

    if interest_on_delay.confidence == Confidence.MISSING:
        flags.append(_make_flag("INTEREST_CLAUSE_MISSING", rules))

    if penalties.confidence != Confidence.MISSING and not penalties.value["capped"]:
        flags.append(_make_flag("PENALTY_UNCAPPED", rules, penalties.clause_ref, penalties.source_text))

    if price_change_clause.confidence != Confidence.MISSING and price_change_clause.value == "unilateral":
        flags.append(_make_flag("UNILATERAL_PRICE_CHANGE", rules, price_change_clause.clause_ref, price_change_clause.source_text))

    if signatures_present.confidence != Confidence.MISSING and signatures_present.value is False:
        flags.append(_make_flag("SIGNATURE_MISSING", rules))

    buyer_undefined = buyer_party.confidence == Confidence.LOW or (
        buyer_party.confidence == Confidence.MISSING and has_duplicate_definition(sentences, rules, rules["keywords"]["buyer_labels"])
    )
    supplier_undefined = supplier_party.confidence == Confidence.LOW or (
        supplier_party.confidence == Confidence.MISSING
        and has_duplicate_definition(sentences, rules, rules["keywords"]["supplier_labels"])
    )
    if buyer_undefined:
        flags.append(_make_flag("TERM_UNDEFINED", rules, buyer_party.clause_ref, buyer_party.source_text))
    if supplier_undefined:
        flags.append(_make_flag("TERM_UNDEFINED", rules, supplier_party.clause_ref, supplier_party.source_text))

    for req in requirements:
        flags.append(_make_flag("CERTIFICATION_REQUIREMENT", rules, req.clause_ref, req.source_text))

    return flags
