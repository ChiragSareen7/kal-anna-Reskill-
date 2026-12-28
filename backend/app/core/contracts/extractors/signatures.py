"""Extracts whether a signature block is present for both parties."""

from __future__ import annotations

from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence


def extract_signatures_present(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    signature_keywords = [kw.lower() for kw in rules["keywords"]["signature_keywords"]]
    matches = [s for s in sentences if any(kw in s.text.lower() for kw in signature_keywords)]

    if not matches:
        return ExtractedField(value=False, source_text="", clause_ref="", paragraph_index=-1, confidence=Confidence.HIGH)

    first = matches[0]
    return ExtractedField(
        value=True,
        source_text=first.text,
        clause_ref=first.clause_ref,
        paragraph_index=first.paragraph_index,
        confidence=Confidence.HIGH,
    )
