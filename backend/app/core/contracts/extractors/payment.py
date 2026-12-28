"""Extracts payment terms (days + the event the clock starts from) and any
interest-on-delay clause."""

from __future__ import annotations

from typing import Any

from app.core.contracts.numbers import find_days, find_percent_period
from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field


def extract_payment_terms(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    patterns = rules["patterns"]
    number_words = rules["number_words"]
    payment_context = [kw.lower() for kw in rules["keywords"]["payment_context"]]
    invoice_triggers = [kw.lower() for kw in rules["keywords"]["payment_trigger_invoice"]]
    acceptance_triggers = [kw.lower() for kw in rules["keywords"]["payment_trigger_acceptance"]]
    ambiguous_keywords = [kw.lower() for kw in rules["keywords"]["ambiguous_keywords"]]

    best: ExtractedField | None = None

    for sentence in sentences:
        lowered = sentence.text.lower()
        found = find_days(sentence.text, patterns, number_words)
        if found is None:
            continue
        days, _matched = found

        has_payment_context = any(kw in lowered for kw in payment_context)
        if not has_payment_context:
            continue  # a day-count in an unrelated clause (e.g. termination notice)

        trigger = "unspecified"
        if any(kw in lowered for kw in invoice_triggers):
            trigger = "invoice"
        elif any(kw in lowered for kw in acceptance_triggers):
            trigger = "acceptance"

        is_ambiguous = any(kw in lowered for kw in ambiguous_keywords)
        confidence = Confidence.LOW if is_ambiguous else Confidence.HIGH

        field = ExtractedField(
            value={"days": days, "trigger": trigger},
            source_text=sentence.text,
            clause_ref=sentence.clause_ref,
            paragraph_index=sentence.paragraph_index,
            confidence=confidence,
        )
        # Prefer the first HIGH-confidence match; keep looking if we've
        # only found an ambiguous one so far, in case a clearer clause
        # exists elsewhere.
        if best is None or (best.confidence == Confidence.LOW and confidence == Confidence.HIGH):
            best = field
        if confidence == Confidence.HIGH:
            break

    return best if best is not None else missing_field()


def extract_interest_on_delay(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    patterns = rules["patterns"]
    interest_context = [kw.lower() for kw in rules["keywords"]["interest_context"]]

    for sentence in sentences:
        lowered = sentence.text.lower()
        if not any(kw in lowered for kw in interest_context):
            continue
        found = find_percent_period(sentence.text, patterns)
        if found is None:
            continue
        rate, period, _matched = found
        return ExtractedField(
            value={"rate_pct": rate, "period": period},
            source_text=sentence.text,
            clause_ref=sentence.clause_ref,
            paragraph_index=sentence.paragraph_index,
            confidence=Confidence.HIGH,
        )
    return missing_field()
