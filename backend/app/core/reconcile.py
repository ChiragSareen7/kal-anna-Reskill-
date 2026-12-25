"""Reconciliation engine (plan Section 7, Phase 3): links bank credits to
invoices with a confidence level per the plan's fixed scale:

    EXACT_REF          1.0  - invoice number recognisable in the narration
    EXACT_AMOUNT_TDS   0.9  - amount matches invoice value net of 0/1/2/10% TDS
    CREDIT_NOTE_NET    0.9  - amount matches only after netting a credit note
    SUBSET_SUM         0.7  - one payment splits across several invoices
    PARTIAL            0.7  - payment is less than any single open invoice
    FUZZY              0.5  - counterparty-name-only guess; never auto-confirmed

Pure functions over in-memory lists. No I/O, no randomness: the same inputs
always produce the same matches, which is what lets the demo say "math
decides, AI only suggests."
"""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from itertools import combinations

from rapidfuzz import fuzz

from app.schemas.domain import (
    BankTransaction,
    CreditNote,
    Invoice,
    MatchMethod,
    MatchResult,
    UnmatchedBankRow,
)

AMOUNT_EPSILON = 25.0
DEFAULT_TDS_RATES = (0.0, 0.01, 0.02, 0.10)
MAX_BATCH_SUBSET_SIZE = 6
TAIL_DIGITS = re.compile(r"\d{3,4}")
RANGE_PATTERN = re.compile(r"\b(\d{3,4})\s*-\s*(\d{3,4})\b")


@dataclass
class ReconciliationResult:
    matches: list[MatchResult] = field(default_factory=list)
    unmatched: list[UnmatchedBankRow] = field(default_factory=list)
    dropped_row_count: int = 0


def invoice_tail(invoice_no: str) -> str:
    """Last run of digits in an invoice number, e.g. '0301' from
    'APX/25-26/0301'. Leading zeros are kept so this matches the same-width
    token a narration contains (bank narrations repeat the invoice tail
    verbatim, zero-padding included)."""
    digits = re.findall(r"\d+", invoice_no)
    return digits[-1] if digits else ""


def net_invoice_values(invoices: list[Invoice], credit_notes: list[CreditNote]) -> dict[str, float]:
    """invoice_no -> value after subtracting any credit notes raised against it."""
    net = {inv.invoice_no: inv.value for inv in invoices}
    for note in credit_notes:
        if note.against_invoice_no in net:
            net[note.against_invoice_no] = max(0.0, net[note.against_invoice_no] - note.value)
    return net


def _supplier_name_score(transaction: BankTransaction, supplier_name: str) -> float:
    if not transaction.counterparty_guess:
        return 0.0
    # Hyphens are kept in counterparty_guess (needed for tail/range detection
    # elsewhere) but would otherwise split a name like "Phase-II" into a
    # different token shape than the narration's "PHASE II" - fold them to
    # spaces for this comparison only.
    narration = transaction.counterparty_guess.replace("-", " ")
    name = supplier_name.upper().replace("-", " ")
    return fuzz.token_sort_ratio(narration, name)


def run_reconciliation(
    invoices: list[Invoice],
    credit_notes: list[CreditNote],
    transactions: list[BankTransaction],
    supplier_names: dict[str, str],
    tds_rates: tuple[float, ...] = DEFAULT_TDS_RATES,
) -> ReconciliationResult:
    """`supplier_names` maps supplier_gstin -> display name, used only to
    disambiguate amount/fuzzy matches by counterparty."""
    net_values = net_invoice_values(invoices, credit_notes)
    credit_note_invoices = {note.against_invoice_no for note in credit_notes}
    remaining: dict[str, float] = dict(net_values)
    by_tail: dict[str, list[Invoice]] = {}
    for inv in invoices:
        by_tail.setdefault(invoice_tail(inv.invoice_no), []).append(inv)

    result = ReconciliationResult()
    credit_rows = [t for t in transactions if t.credit > 0]

    for txn in credit_rows:
        if _try_exact_ref(txn, by_tail, remaining, credit_note_invoices, result):
            continue
        if _try_exact_amount_tds(txn, invoices, remaining, supplier_names, tds_rates, credit_note_invoices, result):
            continue
        if _try_subset_sum(txn, invoices, remaining, result):
            continue
        if _try_partial(txn, invoices, remaining, supplier_names, result):
            continue
        _add_fuzzy_suggestion(txn, invoices, remaining, supplier_names, result)

    return result


def _is_batch_like(narration_text: str) -> bool:
    return "BATCH" in narration_text.upper() or bool(RANGE_PATTERN.search(narration_text))


def _try_exact_ref(
    txn: BankTransaction,
    by_tail: dict[str, list[Invoice]],
    remaining: dict[str, float],
    credit_note_invoices: set[str],
    result: ReconciliationResult,
) -> bool:
    text = txn.counterparty_guess or ""
    if _is_batch_like(text):
        return False
    tokens = set(TAIL_DIGITS.findall(text))
    hits = [inv for tail in tokens for inv in by_tail.get(tail, []) if remaining.get(inv.invoice_no, 0) > AMOUNT_EPSILON]
    if len(hits) != 1:
        return False
    invoice = hits[0]
    allocated = min(txn.credit, remaining[invoice.invoice_no])
    remaining[invoice.invoice_no] -= allocated
    method = MatchMethod.CREDIT_NOTE_NET if invoice.invoice_no in credit_note_invoices else MatchMethod.EXACT_REF
    confidence = 0.9 if method is MatchMethod.CREDIT_NOTE_NET else 1.0
    result.matches.append(
        MatchResult(
            txn_id=txn.txn_id,
            invoice_no=invoice.invoice_no,
            allocated_amount=allocated,
            confidence=confidence,
            method=method,
        )
    )
    return True


def _try_exact_amount_tds(
    txn: BankTransaction,
    invoices: list[Invoice],
    remaining: dict[str, float],
    supplier_names: dict[str, str],
    tds_rates: tuple[float, ...],
    credit_note_invoices: set[str],
    result: ReconciliationResult,
) -> bool:
    best: tuple[float, Invoice, float] | None = None  # (name_score, invoice, tds_pct)
    for inv in invoices:
        open_amount = remaining.get(inv.invoice_no, 0)
        if open_amount <= AMOUNT_EPSILON:
            continue
        for rate in tds_rates:
            expected = open_amount * (1 - rate)
            if abs(txn.credit - expected) <= AMOUNT_EPSILON:
                name = supplier_names.get(inv.supplier_gstin, "")
                score = _supplier_name_score(txn, name)
                if best is None or score > best[0]:
                    best = (score, inv, rate)
                break
    if best is None:
        return False
    _, invoice, rate = best
    allocated = remaining[invoice.invoice_no]
    remaining[invoice.invoice_no] = 0.0
    is_netted = invoice.invoice_no in credit_note_invoices
    method = MatchMethod.CREDIT_NOTE_NET if is_netted else MatchMethod.EXACT_AMOUNT_TDS
    result.matches.append(
        MatchResult(
            txn_id=txn.txn_id,
            invoice_no=invoice.invoice_no,
            allocated_amount=allocated,
            tds_pct_applied=rate,
            confidence=0.9,
            method=method,
        )
    )
    return True


def _try_subset_sum(
    txn: BankTransaction,
    invoices: list[Invoice],
    remaining: dict[str, float],
    result: ReconciliationResult,
) -> bool:
    if not _is_batch_like(txn.counterparty_guess or ""):
        return False
    open_invoices = [inv for inv in invoices if remaining.get(inv.invoice_no, 0) > AMOUNT_EPSILON]
    range_match = RANGE_PATTERN.search(txn.counterparty_guess or "")
    pool = open_invoices
    if range_match:
        lo, hi = int(range_match.group(1)), int(range_match.group(2))
        in_range = [inv for inv in open_invoices if lo <= int(invoice_tail(inv.invoice_no) or -1) <= hi]
        if in_range:
            pool = in_range

    subset = _find_subset(pool, txn.credit) or _find_subset(open_invoices, txn.credit)
    if not subset:
        return False
    for invoice in subset:
        allocated = remaining[invoice.invoice_no]
        remaining[invoice.invoice_no] = 0.0
        result.matches.append(
            MatchResult(
                txn_id=txn.txn_id,
                invoice_no=invoice.invoice_no,
                allocated_amount=allocated,
                confidence=0.7,
                method=MatchMethod.SUBSET_SUM,
            )
        )
    return True


def _find_subset(pool: list[Invoice], target: float) -> list[Invoice] | None:
    candidates = [inv for inv in pool]
    for size in range(2, min(MAX_BATCH_SUBSET_SIZE, len(candidates)) + 1):
        for combo in combinations(candidates, size):
            if abs(sum(inv.value for inv in combo) - target) <= AMOUNT_EPSILON:
                return list(combo)
    return None


def _try_partial(
    txn: BankTransaction,
    invoices: list[Invoice],
    remaining: dict[str, float],
    supplier_names: dict[str, str],
    result: ReconciliationResult,
) -> bool:
    scored = [
        (_supplier_name_score(txn, supplier_names.get(inv.supplier_gstin, "")), inv)
        for inv in invoices
        if remaining.get(inv.invoice_no, 0) > AMOUNT_EPSILON
    ]
    scored = [(score, inv) for score, inv in scored if score >= 60]
    if not scored:
        return False
    scored.sort(key=lambda pair: (-pair[0], pair[1].invoice_date))
    _, invoice = scored[0]
    if txn.credit >= remaining[invoice.invoice_no] - AMOUNT_EPSILON:
        return False
    remaining[invoice.invoice_no] -= txn.credit
    result.matches.append(
        MatchResult(
            txn_id=txn.txn_id,
            invoice_no=invoice.invoice_no,
            allocated_amount=txn.credit,
            confidence=0.7,
            method=MatchMethod.PARTIAL,
        )
    )
    return True


def _add_fuzzy_suggestion(
    txn: BankTransaction,
    invoices: list[Invoice],
    remaining: dict[str, float],
    supplier_names: dict[str, str],
    result: ReconciliationResult,
) -> None:
    open_invoices = [inv for inv in invoices if remaining.get(inv.invoice_no, 0) > AMOUNT_EPSILON]
    if not open_invoices:
        result.unmatched.append(UnmatchedBankRow(txn_id=txn.txn_id))
        return
    scored = sorted(
        open_invoices,
        key=lambda inv: _supplier_name_score(txn, supplier_names.get(inv.supplier_gstin, "")),
        reverse=True,
    )
    best = scored[0]
    best_name = supplier_names.get(best.supplier_gstin, "this supplier")
    result.unmatched.append(
        UnmatchedBankRow(
            txn_id=txn.txn_id,
            ai_suggested_invoice_no=best.invoice_no,
            ai_suggestion_text=(
                f"This looks like a payment to {best_name} for invoice {best.invoice_no} "
                f"(₹{best.value:,.0f}), based on the name in the narration."
            ),
        )
    )
