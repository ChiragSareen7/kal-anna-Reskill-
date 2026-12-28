"""Extracts the contract date and the term (duration) of the agreement."""

from __future__ import annotations

import re
from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field

_DATE_PATTERN = re.compile(
    r"\b(\d{1,2}(?:st|nd|rd|th)?\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}"
    r"|(?:January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{1,2},?\s+\d{4}"
    r"|\d{1,2}[-/]\d{1,2}[-/]\d{4})\b",
    re.IGNORECASE,
)

_CONTRACT_DATE_CONTEXT = re.compile(r"\b(effective as of|made on|dated|effective date is|entered into on)\b", re.IGNORECASE)

_DURATION_PATTERN = re.compile(r"\b(\d{1,3})\s*(months?|years?|weeks?|days?)\b", re.IGNORECASE)

_DELIVERY_CONTEXT = ("delivery", "deliver the goods", "shall deliver", "lead time", "dispatch")


def extract_contract_date(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    for sentence in sentences:
        if _CONTRACT_DATE_CONTEXT.search(sentence.text):
            m = _DATE_PATTERN.search(sentence.text)
            if m:
                return ExtractedField(
                    value=m.group(0),
                    source_text=sentence.text,
                    clause_ref=sentence.clause_ref,
                    paragraph_index=sentence.paragraph_index,
                    confidence=Confidence.HIGH,
                )
    # Fall back to any sentence with a recognisable date, lower confidence
    # since we can't confirm it's actually the contract's effective date.
    for sentence in sentences:
        m = _DATE_PATTERN.search(sentence.text)
        if m:
            return ExtractedField(
                value=m.group(0),
                source_text=sentence.text,
                clause_ref=sentence.clause_ref,
                paragraph_index=sentence.paragraph_index,
                confidence=Confidence.MEDIUM,
            )
    return missing_field()


def extract_term(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    term_keywords = [kw.lower() for kw in rules["keywords"]["term_keywords"]]
    for sentence in sentences:
        lowered = sentence.text.lower()
        if any(kw in lowered for kw in term_keywords):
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


def extract_delivery_timeline(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    for sentence in sentences:
        lowered = sentence.text.lower()
        if not any(kw in lowered for kw in _DELIVERY_CONTEXT):
            continue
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
