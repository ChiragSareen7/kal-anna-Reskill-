"""UTR and date-parser rules from the build plan, Section 6F / Section 10."""

import pytest

from app.core.parsers import detect_mode_and_utr, parse_bank_csv_rows, parse_date_ddmmyyyy
from app.schemas.domain import BankMode


def test_dd_mm_yyyy_parses() -> None:
    assert str(parse_date_ddmmyyyy("14-11-2026")) == "2026-11-14"


def test_iso_date_in_gstr1_field_is_rejected() -> None:
    with pytest.raises(ValueError):
        parse_date_ddmmyyyy("2026-11-14")


@pytest.mark.parametrize(
    ("narration", "expected_mode"),
    [
        ("NEFT/HDFC261129001234/APEX AUTO OEM LTD/APX/25-26/0301", BankMode.NEFT),
        ("RTGS/HDFCR26120100987654321/APEX AUTO OEM LTD/SPA 0398", BankMode.RTGS),
        ("IMPS/609812345678/APEX AUTO OEM/INV 0404-0408 BATCH", BankMode.IMPS),
    ],
)
def test_utr_shapes_are_accepted(narration: str, expected_mode: BankMode) -> None:
    mode, utr, _ = detect_mode_and_utr(narration)
    assert mode == expected_mode
    assert utr is not None


def test_malformed_utr_is_rejected_readably() -> None:
    mode, utr, _ = detect_mode_and_utr("NEFT/TOOSHORT/SOME PAYEE")
    assert mode == BankMode.UNKNOWN
    assert utr is None


def test_bad_csv_row_gives_readable_error_not_a_crash() -> None:
    rows = [
        {"txn_id": "B1", "value_date": "not-a-date", "narration": "x", "debit": "0", "credit": "100", "balance": "100"},
    ]
    parsed = parse_bank_csv_rows(rows)
    assert parsed.transactions == []
    assert len(parsed.errors) == 1
    assert "date" in parsed.errors[0].message.lower()
