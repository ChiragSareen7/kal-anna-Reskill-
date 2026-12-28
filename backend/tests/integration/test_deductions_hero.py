"""Golden-file test for the Deduction Tracker against the real hero bank
CSV/GSTR-1 fixtures (unmodified - nothing here is invented for the test).
Reuses the real run_reconciliation() output, so these counts are a direct
consequence of the existing hero data, not hand-typed expectations:

  - APX/25-26/0296 and APX/25-26/0420 are paid at 98% of face value with no
    invoice reference in the narration -> EXACT_AMOUNT_TDS at rate 0.02 ->
    TDS_EXPLAINED.
  - APX/25-26/0431 is paid in full less a CN/25-26/0001 credit note ->
    CREDIT_NOTE_NET -> CREDIT_NOTE_EXPLAINED.
  - APX/25-26/0311 is paid exactly 50% with a narration ("PART PAY") that
    contains none of the configured deduction keywords -> PARTIAL with no
    TDS/credit-note explanation -> UNEXPLAINED_SHORTFALL.
  - Every other hero invoice is paid in full (within tolerance) -> excluded.
  - No hero bank narration contains a configured deduction keyword, so
    NARRATED_DEDUCTION has zero occurrences here - see
    tests/unit/test_deductions.py for that branch's coverage.

The unexplained total asserted below is summed from the computed rows, not
typed in by hand.
"""

from __future__ import annotations

import csv
import json
from pathlib import Path

from app.config import get_config
from app.core.deductions import DeductionCandidate, DeductionClass, compute_deductions, real_cash_from_match
from app.core.parsers import parse_bank_csv_rows, parse_gstr1_bundle
from app.core.reconcile import run_reconciliation

SEED_DIR = Path(__file__).resolve().parents[3] / "data" / "seed"


def _load_candidates() -> list[DeductionCandidate]:
    gstr1_data = json.loads((SEED_DIR / "gstr1_hero.json").read_text())
    parsed_gstr1 = parse_gstr1_bundle(gstr1_data)
    with (SEED_DIR / "bank_hero.csv").open(newline="") as fh:
        rows = list(csv.DictReader(fh))
    parsed_bank = parse_bank_csv_rows(rows)
    suppliers = json.loads((SEED_DIR / "suppliers.json").read_text())
    supplier_names = {s["gstin"]: s["name"] for s in suppliers}

    result = run_reconciliation(parsed_gstr1.invoices, parsed_gstr1.credit_notes, parsed_bank.transactions, supplier_names)

    invoices_by_no = {i.invoice_no: i for i in parsed_gstr1.invoices}
    txn_by_id = {t.txn_id: t for t in parsed_bank.transactions}
    credit_notes_by_invoice: dict[str, list] = {}
    for note in parsed_gstr1.credit_notes:
        credit_notes_by_invoice.setdefault(note.against_invoice_no, []).append(note)

    credited_by_invoice: dict[str, float] = {}
    tds_by_invoice: dict[str, float] = {}
    narration_by_invoice: dict[str, str] = {}
    for m in result.matches:
        cash = real_cash_from_match(m.allocated_amount, m.tds_pct_applied)
        credited_by_invoice[m.invoice_no] = credited_by_invoice.get(m.invoice_no, 0.0) + cash
        if m.tds_pct_applied > tds_by_invoice.get(m.invoice_no, 0.0):
            tds_by_invoice[m.invoice_no] = m.tds_pct_applied
        txn = txn_by_id.get(m.txn_id)
        if txn is not None:
            narration_by_invoice[m.invoice_no] = txn.narration

    candidates: list[DeductionCandidate] = []
    for invoice_no, actual in credited_by_invoice.items():
        invoice = invoices_by_no[invoice_no]
        notes = credit_notes_by_invoice.get(invoice_no, [])
        candidates.append(
            DeductionCandidate(
                invoice_no=invoice_no,
                buyer_gstin=invoice.buyer_gstin,
                buyer_name="Apex Auto OEM Ltd",
                supplier_gstin=invoice.supplier_gstin,
                expected_credit=invoice.value,
                actual_credited=actual,
                tds_pct_applied=tds_by_invoice.get(invoice_no, 0.0),
                credit_note_refs=tuple(n.credit_note_no for n in notes),
                credit_note_total=sum(n.value for n in notes),
                narration=narration_by_invoice.get(invoice_no, ""),
            )
        )
    return candidates


def test_hero_deduction_classes_match_the_known_shape() -> None:
    config = get_config()
    candidates = _load_candidates()
    rows = compute_deductions(candidates, config.deductions.tolerance_amount, tuple(config.deductions.keywords))

    by_class: dict[DeductionClass, list[str]] = {}
    for row in rows:
        by_class.setdefault(row.deduction_class, []).append(row.invoice_no)

    assert sorted(by_class.get(DeductionClass.TDS_EXPLAINED, [])) == ["APX/25-26/0296", "APX/25-26/0420"]
    assert by_class.get(DeductionClass.CREDIT_NOTE_EXPLAINED, []) == ["APX/25-26/0431"]
    assert by_class.get(DeductionClass.UNEXPLAINED_SHORTFALL, []) == ["APX/25-26/0311"]
    assert DeductionClass.NARRATED_DEDUCTION not in by_class

    unexplained_total = sum(r.shortfall for r in rows if r.deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL)
    assert unexplained_total == 9_50_000.0  # 19,00,000 invoice paid at exactly 50%
