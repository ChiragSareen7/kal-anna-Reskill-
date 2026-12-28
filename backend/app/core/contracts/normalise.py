"""Splits raw contract text into numbered clauses and sentences, each with
a stable paragraph index - the foundation every extractor builds on. Pure
text processing: no model, no network.

Expected shape (not enforced, just what the fixtures use): a clause is a
line that is just a number, a period, and an upper-case-ish heading
("3. PAYMENT TERMS"), followed by one or more lines of body text before the
next clause header. Text that appears before the first numbered clause
(e.g. a title block) is still captured, as clause "0" with no heading.
"""

from __future__ import annotations

import re

from app.core.contracts.types import Sentence

_CLAUSE_HEADER = re.compile(r"^\s*(\d+(?:\.\d+)?)\.\s+(\S.*?)\s*$")
# Split sentences on '.', '!' or '?' followed by whitespace and a capital
# letter/quote/digit, but only when the character immediately before the
# punctuation is a letter, digit-followed-by-closing-paren, or closing
# quote - this keeps "Rs. 1,850/-" and "60 days." from splitting mid-clause
# while still splitting ordinary sentences.
_SENTENCE_SPLIT = re.compile(r"(?<=[a-zA-Z%\)])(?<!Rs)(?<!No)(?<!Mr)(?<!Dr)[.!?]\s+(?=[A-Z0-9\"“])")


def _looks_like_heading(text: str) -> bool:
    if len(text) > 70 or "." in text.rstrip(".") or len(text.split()) > 8:
        return False
    letters = [c for c in text if c.isalpha()]
    if not letters:
        return False
    return sum(1 for c in letters if c.isupper()) / len(letters) > 0.6


def split_into_sentences(paragraph: str) -> list[str]:
    paragraph = paragraph.strip()
    if not paragraph:
        return []
    parts = _SENTENCE_SPLIT.split(paragraph)
    sentences = []
    for part in parts:
        part = part.strip()
        if part and not part.endswith((".", "!", "?")):
            part += "."
        if part:
            sentences.append(part)
    return sentences


def normalise(text: str) -> list[Sentence]:
    lines = text.replace("\r\n", "\n").split("\n")

    clauses: list[tuple[str, str, list[str]]] = []  # (number, heading, body_lines)
    current_number = "0"
    current_heading = ""
    current_body: list[str] = []

    for line in lines:
        stripped = line.strip()
        if not stripped:
            continue
        match = _CLAUSE_HEADER.match(stripped)
        if match:
            remainder = match.group(2)
            if _looks_like_heading(remainder):
                clauses.append((current_number, current_heading, current_body))
                current_number, current_heading, current_body = match.group(1), remainder, []
                continue
            # A numbered paragraph where the whole line is body text, e.g.
            # "3. Buyer shall pay Supplier within 60 days ..." - still a
            # new clause, just with no separate heading.
            clauses.append((current_number, current_heading, current_body))
            current_number, current_heading, current_body = match.group(1), "", [remainder]
            continue
        current_body.append(stripped)

    clauses.append((current_number, current_heading, current_body))

    sentences: list[Sentence] = []
    paragraph_index = 0
    for number, heading, body_lines in clauses:
        paragraph = " ".join(body_lines)
        for sentence_text in split_into_sentences(paragraph):
            sentences.append(
                Sentence(text=sentence_text, clause_number=number, clause_heading=heading, paragraph_index=paragraph_index)
            )
            paragraph_index += 1

    return sentences
