"""Extracts the Buyer and Supplier from the contract header's defined
terms - e.g. 'Apex Auto OEM Ltd ("Buyer")'. Never guesses which name is
right when the same defined term is used for two different names."""

from __future__ import annotations

import re
from typing import Any

from app.core.contracts.types import Confidence, ExtractedField, Sentence, missing_field


def _extract_party(sentences: list[Sentence], rules: dict[str, Any], label_words: list[str]) -> ExtractedField:
    pattern = rules["patterns"]["defined_term"]
    label_words_lower = {w.lower() for w in label_words}
    matches: list[tuple[str, Sentence]] = []

    for sentence in sentences:
        for m in re.finditer(pattern, sentence.text):
            name, label = m.group(1).strip().rstrip(","), m.group(2)
            if label.lower() in label_words_lower:
                matches.append((name, sentence))

    if not matches:
        return missing_field()

    distinct_names = {name for name, _ in matches}
    if len(distinct_names) > 1:
        # The same defined term (e.g. "the Supplier") names more than one
        # company - genuinely ambiguous. Point at the conflicting sentence
        # rather than silently picking the first match.
        _, conflicting_sentence = matches[-1]
        return ExtractedField(
            value=None,
            source_text=conflicting_sentence.text,
            clause_ref=conflicting_sentence.clause_ref,
            paragraph_index=conflicting_sentence.paragraph_index,
            confidence=Confidence.LOW,
        )

    name, sentence = matches[0]
    return ExtractedField(
        value=name,
        source_text=sentence.text,
        clause_ref=sentence.clause_ref,
        paragraph_index=sentence.paragraph_index,
        confidence=Confidence.HIGH,
    )


def extract_buyer(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    return _extract_party(sentences, rules, rules["keywords"]["buyer_labels"])


def extract_supplier(sentences: list[Sentence], rules: dict[str, Any]) -> ExtractedField:
    return _extract_party(sentences, rules, rules["keywords"]["supplier_labels"])


def has_duplicate_definition(sentences: list[Sentence], rules: dict[str, Any], label_words: list[str]) -> bool:
    """True if the same defined term maps to more than one distinct name -
    used by flags.py to raise TERM_UNDEFINED without re-deriving the
    party extraction's own ambiguity logic."""
    pattern = rules["patterns"]["defined_term"]
    label_words_lower = {w.lower() for w in label_words}
    names = set()
    for sentence in sentences:
        for m in re.finditer(pattern, sentence.text):
            name, label = m.group(1).strip().rstrip(","), m.group(2)
            if label.lower() in label_words_lower:
                names.add(name)
    return len(names) > 1
