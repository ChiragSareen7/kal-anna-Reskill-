"""Extracts supplier and buyer obligations: sentences containing "shall",
assigned to whichever party is the grammatical subject. A sentence whose
subject doesn't match either party's keyword list is skipped rather than
guessed into one bucket or the other."""

from __future__ import annotations

import re
from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence

_SUBJECT_BEFORE_SHALL = re.compile(r"\b([A-Za-z][a-zA-Z\-]*)\s+shall\b")


def _subject_of(sentence_text: str) -> str | None:
    m = _SUBJECT_BEFORE_SHALL.search(sentence_text)
    return m.group(1).lower() if m else None


def _extract_obligations(sentences: list[Sentence], subject_keywords: list[str]) -> list[ExtractedField]:
    keywords_lower = {kw.lower() for kw in subject_keywords}
    results: list[ExtractedField] = []
    for sentence in sentences:
        subject = _subject_of(sentence.text)
        if subject is not None and subject in keywords_lower:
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


def extract_supplier_obligations(sentences: list[Sentence], rules: dict[str, Any]) -> list[ExtractedField]:
    return _extract_obligations(sentences, rules["keywords"]["obligation_subject_supplier"])


def extract_buyer_obligations(sentences: list[Sentence], rules: dict[str, Any]) -> list[ExtractedField]:
    return _extract_obligations(sentences, rules["keywords"]["obligation_subject_buyer"])
