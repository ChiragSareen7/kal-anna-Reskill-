"""Regression test for the hero demo fixtures: every plan Section 6E test
case must classify the way the demo script claims it does."""

import csv
import json
from pathlib import Path

from app.core.parsers import parse_bank_csv_rows, parse_gstr1_bundle
from app.core.reconcile import run_reconciliation
from app.schemas.domain import MatchMethod

SEED_DIR = Path(__file__).resolve().parents[3] / "data" / "seed"


def _load():
    gstr1_data = json.loads((SEED_DIR / "gstr1_hero.json").read_text())
    parsed_gstr1 = parse_gstr1_bundle(gstr1_data)
    with (SEED_DIR / "bank_hero.csv").open(newline="") as fh:
        rows = list(csv.DictReader(fh))
    parsed_bank = parse_bank_csv_rows(rows)
    suppliers = json.loads((SEED_DIR / "suppliers.json").read_text())
    supplier_names = {s["gstin"]: s["name"] for s in suppliers}
    return parsed_gstr1, parsed_bank, supplier_names


def test_hero_files_parse_with_zero_dropped_rows() -> None:
    parsed_gstr1, parsed_bank, _ = _load()
    assert parsed_gstr1.errors == []
    assert parsed_bank.errors == []
    assert len(parsed_bank.transactions) == 14


def test_hero_reconciliation_covers_every_plan_test_case() -> None:
    parsed_gstr1, parsed_bank, supplier_names = _load()
    result = run_reconciliation(parsed_gstr1.invoices, parsed_gstr1.credit_notes, parsed_bank.transactions, supplier_names)

    methods_used = {m.method for m in result.matches}
    assert methods_used == {
        MatchMethod.EXACT_REF,
        MatchMethod.EXACT_AMOUNT_TDS,
        MatchMethod.SUBSET_SUM,
        MatchMethod.PARTIAL,
        MatchMethod.CREDIT_NOTE_NET,
    }

    all_invoice_nos = {i.invoice_no for i in parsed_gstr1.invoices}
    matched_invoice_nos = {m.invoice_no for m in result.matches}
    assert matched_invoice_nos == all_invoice_nos, "every hero invoice should be explained by some match"

    assert len(result.unmatched) == 1
    assert result.unmatched[0].txn_id == "B008"

    match_rate = len(matched_invoice_nos) / len(all_invoice_nos)
    assert match_rate >= 0.90, "Page 11 claims at least 90% match rate on the hero/ground-truth set"
