"""Extracts the scope of the agreement and any certification/quality
standard requirements (informational - these are reasonable asks, not
risks, see flags.py's CERTIFICATION_REQUIREMENT)."""

from __future__ import annotations

from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field


def extract_scope(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    scope_keywords = [kw.lower() for kw in rules["keywords"]["scope_keywords"]]
    for sentence in sentences:
        lowered = sentence.text.lower()
        if any(kw in lowered for kw in scope_keywords):
            return ExtractedField(
                value=sentence.text,
                source_text=sentence.text,
                clause_ref=sentence.clause_ref,
                paragraph_index=sentence.paragraph_index,
                confidence=Confidence.HIGH,
            )
    return missing_field()


def extract_requirements(sentences: list[Sentence], rules: dict[str, Any]) -> list[ExtractedField]:
    certification_keywords = [kw.lower() for kw in rules["keywords"]["certification_keywords"]]
    results: list[ExtractedField] = []
    for sentence in sentences:
        lowered = sentence.text.lower()
        if any(kw in lowered for kw in certification_keywords):
            results.append(
                ExtractedField(
                    value=sentence.text,
                    source_text=sentence.text,
                    clause_ref=sentence.clause_ref,
                    paragraph_index=sentence.paragraph_index,
                    confidence=Confidence.HIGH,
                )
            )
    return results
