"""Deduction Tracker (Phase 2, Round 1): for every invoice that received at
least some bank credit, compares what should have arrived (the invoice's
face value) against what the bank actually credited, and classifies any
meaningful gap. Pure function, no I/O, no randomness - same "math decides"
pattern as reconcile.py/scoring.py.

Classification order (first match wins):
    1. TDS_EXPLAINED          - the gap matches a TDS rate the reconciliation
                                engine itself detected on this invoice,
                                within tolerance.
    2. CREDIT_NOTE_EXPLAINED  - a credit note against this invoice explains
                                the remaining gap, within tolerance.
    3. NARRATED_DEDUCTION     - the bank narration contains a deduction
                                keyword (config-driven, case-insensitive:
                                "short", "penalty", "debit", "recovery",
                                "LD", "rejection").
    4. UNEXPLAINED_SHORTFALL  - none of the above explains it. The supplier
                                should ask the buyer for a written reason.

An invoice that was never credited anything at all isn't in scope here -
that's just unpaid, not a deduction story. An invoice credited its full
face value (within tolerance) isn't in scope either - there's nothing to
explain.
"""

from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum


class DeductionClass(StrEnum):
    TDS_EXPLAINED = "TDS_EXPLAINED"
    CREDIT_NOTE_EXPLAINED = "CREDIT_NOTE_EXPLAINED"
    NARRATED_DEDUCTION = "NARRATED_DEDUCTION"
    UNEXPLAINED_SHORTFALL = "UNEXPLAINED_SHORTFALL"


@dataclass(frozen=True)
class DeductionCandidate:
    """One invoice that received some bank credit, with everything needed
    to explain any gap between its face value and what actually arrived.
    Deliberately plain data (no DB/pydantic coupling) so this module can be
    fed either from a live reconciliation run or from seeded historical
    invoices - see app/api/deductions.py and the golden-file test."""

    invoice_no: str
    buyer_gstin: str
    buyer_name: str
    supplier_gstin: str
    expected_credit: float
    actual_credited: float
    tds_pct_applied: float = 0.0
    credit_note_refs: tuple[str, ...] = field(default_factory=tuple)
    credit_note_total: float = 0.0
    narration: str = ""


@dataclass(frozen=True)
class DeductionRow:
    invoice_no: str
    buyer_gstin: str
    buyer_name: str
    supplier_gstin: str
    expected_credit: float
    actual_credited: float
    shortfall: float
    deduction_class: DeductionClass
    explanation: str


def real_cash_from_match(allocated_amount: float, tds_pct_applied: float) -> float:
    """reconcile.py's EXACT_AMOUNT_TDS match deliberately allocates an
    invoice's full remaining value once a TDS rate explains the gap (the
    invoice is considered fully cleared for bookkeeping), even though the
    actual bank credit was less by that rate. MatchResult.allocated_amount
    therefore is NOT the same as the real bank cash whenever tds_pct_applied
    is nonzero - this reverses that to recover it. For every other match
    method, tds_pct_applied is 0 and allocated_amount already is the real
    cash, so this is a no-op."""
    return allocated_amount * (1 - tds_pct_applied)


def compute_deductions(
    candidates: list[DeductionCandidate],
    tolerance_amount: float,
    keywords: tuple[str, ...],
) -> list[DeductionRow]:
    lowered_keywords = [kw.lower() for kw in keywords]
    rows: list[DeductionRow] = []

    for c in candidates:
        shortfall = c.expected_credit - c.actual_credited
        if shortfall <= tolerance_amount:
            continue  # fully paid (or overpaid) - nothing to track

        if c.tds_pct_applied > 0 and abs(shortfall - c.expected_credit * c.tds_pct_applied) <= tolerance_amount:
            rows.append(
                _row(
                    c,
                    shortfall,
                    DeductionClass.TDS_EXPLAINED,
                    f"Matches the {c.tds_pct_applied * 100:.0f}% TDS already applied on this invoice.",
                )
            )
            continue

        if c.credit_note_refs and abs(shortfall - c.credit_note_total) <= tolerance_amount:
            rows.append(
                _row(
                    c,
                    shortfall,
                    DeductionClass.CREDIT_NOTE_EXPLAINED,
                    f"Matches credit note(s) {', '.join(c.credit_note_refs)}.",
                )
            )
            continue

        narration_lower = c.narration.lower()
        hit = next((kw for kw in lowered_keywords if kw in narration_lower), None)
        if hit:
            rows.append(
                _row(
                    c,
                    shortfall,
                    DeductionClass.NARRATED_DEDUCTION,
                    f'Bank narration mentions "{hit}": "{c.narration}"',
                )
            )
            continue

        rows.append(
            _row(
                c,
                shortfall,
                DeductionClass.UNEXPLAINED_SHORTFALL,
                "No TDS, credit note or narration explains this gap.",
            )
        )

    return rows


def _row(c: DeductionCandidate, shortfall: float, deduction_class: DeductionClass, explanation: str) -> DeductionRow:
    return DeductionRow(
        invoice_no=c.invoice_no,
        buyer_gstin=c.buyer_gstin,
        buyer_name=c.buyer_name,
        supplier_gstin=c.supplier_gstin,
        expected_credit=round(c.expected_credit, 2),
        actual_credited=round(c.actual_credited, 2),
        shortfall=round(shortfall, 2),
        deduction_class=deduction_class,
        explanation=explanation,
    )
