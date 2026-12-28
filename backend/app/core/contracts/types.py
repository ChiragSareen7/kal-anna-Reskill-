"""Shared types for the Contract Parser (Phase 2, Round 2). Every extracted
field carries its own evidence - no value is ever reported without the
exact sentence it came from."""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any


class Confidence(StrEnum):
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"
    MISSING = "MISSING"


class FlagSeverity(StrEnum):
    INFO = "INFO"
    MEDIUM = "MEDIUM"
    HIGH = "HIGH"


@dataclass(frozen=True)
class Sentence:
    """One sentence, with a stable position in the document so every
    extracted value can point back to exactly where it came from."""

    text: str
    clause_number: str
    clause_heading: str
    paragraph_index: int

    @property
    def clause_ref(self) -> str:
        if not self.clause_number:
            return ""
        return f"Clause {self.clause_number}"


@dataclass(frozen=True)
class ExtractedField:
    """One extracted fact. `value` is None whenever confidence is MISSING -
    an absent or unresolved field is never guessed at."""

    value: Any
    source_text: str = ""
    clause_ref: str = ""
    paragraph_index: int = -1
    confidence: Confidence = Confidence.MISSING

    def to_dict(self) -> dict[str, Any]:
        return {
            "value": self.value,
            "source_text": self.source_text,
            "clause_ref": self.clause_ref,
            "paragraph_index": self.paragraph_index,
            "confidence": self.confidence.value,
        }


def missing_field() -> ExtractedField:
    return ExtractedField(value=None, source_text="", clause_ref="", paragraph_index=-1, confidence=Confidence.MISSING)


@dataclass(frozen=True)
class Flag:
    code: str
    severity: FlagSeverity
    message: str
    clause_ref: str = ""
    source_text: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            "code": self.code,
            "severity": self.severity.value,
            "message": self.message,
            "clause_ref": self.clause_ref,
            "source_text": self.source_text,
        }


@dataclass(frozen=True)
class ContractExtraction:
    buyer_party: ExtractedField
    supplier_party: ExtractedField
    contract_date: ExtractedField
    scope: ExtractedField
    term: ExtractedField
    price: ExtractedField
    price_change_clause: ExtractedField
    payment_terms: ExtractedField
    interest_on_delay: ExtractedField
    penalties: ExtractedField
    delivery_timeline: ExtractedField
    supplier_obligations: list[ExtractedField]
    buyer_obligations: list[ExtractedField]
    requirements: list[ExtractedField]
    termination_notice: ExtractedField
    governing_law: ExtractedField
    dispute_resolution: ExtractedField
    signatures_present: ExtractedField
    flags: list[Flag] = field(default_factory=list)
    summary: str = ""

    def to_dict(self) -> dict[str, Any]:
        return {
            "buyer_party": self.buyer_party.to_dict(),
            "supplier_party": self.supplier_party.to_dict(),
            "contract_date": self.contract_date.to_dict(),
            "scope": self.scope.to_dict(),
            "term": self.term.to_dict(),
            "price": self.price.to_dict(),
            "price_change_clause": self.price_change_clause.to_dict(),
            "payment_terms": self.payment_terms.to_dict(),
            "interest_on_delay": self.interest_on_delay.to_dict(),
            "penalties": self.penalties.to_dict(),
            "delivery_timeline": self.delivery_timeline.to_dict(),
            "supplier_obligations": [f.to_dict() for f in self.supplier_obligations],
            "buyer_obligations": [f.to_dict() for f in self.buyer_obligations],
            "requirements": [f.to_dict() for f in self.requirements],
            "termination_notice": self.termination_notice.to_dict(),
            "governing_law": self.governing_law.to_dict(),
            "dispute_resolution": self.dispute_resolution.to_dict(),
            "signatures_present": self.signatures_present.to_dict(),
            "flags": [f.to_dict() for f in self.flags],
            "summary": self.summary,
        }
