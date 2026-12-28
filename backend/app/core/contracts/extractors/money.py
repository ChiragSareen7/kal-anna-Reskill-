"""Extracts the contract price (excluding GST) and whether the contract
lets one side change the price unilaterally."""

from __future__ import annotations

from typing import Any

from app.core.contracts.numbers import find_money
from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field

_GST_CONTEXT = ("excluding gst", "exclusive of gst", "plus applicable gst", "gst extra", "excludes gst")


def extract_price(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    patterns = rules["patterns"]
    candidates: list[tuple[ExtractedField, bool]] = []  # (field, mentions_gst_explicitly)

    for sentence in sentences:
        found = find_money(sentence.text, patterns)
        if found is None:
            continue
        amount, _matched = found
        lowered = sentence.text.lower()
        mentions_gst = any(phrase in lowered for phrase in _GST_CONTEXT)
        confidence = Confidence.HIGH if mentions_gst else Confidence.MEDIUM
        field = ExtractedField(
            value=amount,
            source_text=sentence.text,
            clause_ref=sentence.clause_ref,
            paragraph_index=sentence.paragraph_index,
            confidence=confidence,
        )
        candidates.append((field, mentions_gst))

    if not candidates:
        return missing_field()

    for field, mentions_gst in candidates:
        if mentions_gst:
            return field
    return candidates[0][0]


def extract_price_change_clause(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    unilateral_keywords = [kw.lower() for kw in rules["keywords"]["price_change_unilateral_keywords"]]
    mutual_keywords = [kw.lower() for kw in rules["keywords"]["price_change_mutual_keywords"]]

    for sentence in sentences:
        lowered = sentence.text.lower()
        if "price" not in lowered:
            continue
        if any(kw in lowered for kw in unilateral_keywords):
            return ExtractedField(
                value="unilateral",
                source_text=sentence.text,
                clause_ref=sentence.clause_ref,
                paragraph_index=sentence.paragraph_index,
                confidence=Confidence.HIGH,
            )
        if any(kw in lowered for kw in mutual_keywords):
            return ExtractedField(
                value="mutual_consent_required",
                source_text=sentence.text,
                clause_ref=sentence.clause_ref,
                paragraph_index=sentence.paragraph_index,
                confidence=Confidence.HIGH,
            )
    return missing_field()
