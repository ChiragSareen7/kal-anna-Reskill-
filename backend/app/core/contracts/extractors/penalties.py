"""Extracts any penalty / liquidated-damages clause and whether it's
capped - see flags.py's PENALTY_UNCAPPED."""

from __future__ import annotations

from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field


def extract_penalties(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    penalty_context = [kw.lower() for kw in rules["keywords"]["penalty_context"]]
    cap_keywords = [kw.lower() for kw in rules["keywords"]["penalty_cap_keywords"]]

    penalty_sentences = [s for s in sentences if any(kw in s.text.lower() for kw in penalty_context)]
    if not penalty_sentences:
        return missing_field()

    capped = any(any(kw in s.text.lower() for kw in cap_keywords) for s in penalty_sentences)
    first = penalty_sentences[0]
    return ExtractedField(
        value={"present": True, "capped": capped},
        source_text=first.text,
        clause_ref=first.clause_ref,
        paragraph_index=first.paragraph_index,
        confidence=Confidence.HIGH,
    )
