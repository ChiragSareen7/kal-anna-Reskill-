"""Extracts termination notice period, governing law and dispute
resolution mechanism - the boilerplate clauses that are still worth
checking are actually present."""

from __future__ import annotations

import re
from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field

_DURATION_PATTERN = re.compile(r"\b(\d{1,3})\s*(months?|years?|weeks?|days?)\b", re.IGNORECASE)


def extract_termination_notice(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    termination_keywords = [kw.lower() for kw in rules["keywords"]["termination_keywords"]]
    for sentence in sentences:
        lowered = sentence.text.lower()
        if any(kw in lowered for kw in termination_keywords):
            m = _DURATION_PATTERN.search(sentence.text)
            if m:
                value = f"{m.group(1)} {m.group(2).lower()}"
                return ExtractedField(
                    value=value,
                    source_text=sentence.text,
                    clause_ref=sentence.clause_ref,
                    paragraph_index=sentence.paragraph_index,
                    confidence=Confidence.HIGH,
                )
    return missing_field()


def extract_governing_law(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    keywords = [kw.lower() for kw in rules["keywords"]["governing_law_keywords"]]
    for sentence in sentences:
        if any(kw in sentence.text.lower() for kw in keywords):
            return ExtractedField(
                value=sentence.text,
                source_text=sentence.text,
                clause_ref=sentence.clause_ref,
                paragraph_index=sentence.paragraph_index,
                confidence=Confidence.HIGH,
            )
    return missing_field()


def extract_dispute_resolution(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    keywords = [kw.lower() for kw in rules["keywords"]["dispute_resolution_keywords"]]
    for sentence in sentences:
        if any(kw in sentence.text.lower() for kw in keywords):
            return ExtractedField(
                value=sentence.text,
                source_text=sentence.text,
                clause_ref=sentence.clause_ref,
                paragraph_index=sentence.paragraph_index,
                confidence=Confidence.HIGH,
            )
    return missing_field()
