"""Parsers for the two upload formats: GSTR-1 B2B/CDNR JSON and a bank
statement CSV. Pure functions over already-read bytes/text/dicts — no file
I/O happens here, only in the API layer that calls these.

GSTR-1 schema note (plan Section 6D, marked "structure only, [VERIFY] against
the live GST portal schema"): a GSTR-1 is filed by the seller. Top-level
`gstin` is the filer (the supplier uploading their own return). Each invoice's
`ctin` is the counterparty — the buyer being scored — which is why buyer
scoring keys off `ctin`, not the top-level `gstin`.
"""

from __future__ import annotations

import re
from datetime import date, datetime
from typing import Any

from pydantic import BaseModel

from app.schemas.domain import BankMode, BankTransaction, CreditNote, Invoice

DDMMYYYY = re.compile(r"^(\d{2})-(\d{2})-(\d{4})$")
ISO_DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

UTR_RULES: dict[BankMode, re.Pattern[str]] = {
    BankMode.NEFT: re.compile(r"^[A-Z0-9]{16}$"),
    BankMode.RTGS: re.compile(r"^[A-Z0-9]{22}$"),
    BankMode.IMPS: re.compile(r"^\d{12}$"),
}

NARRATION_PATTERN = re.compile(r"^(NEFT|RTGS|IMPS)/([A-Z0-9]+)/(.*)$")


class RowError(BaseModel):
    row_number: int
    message: str


class ParsedBankFile(BaseModel):
    transactions: list[BankTransaction]
    errors: list[RowError]


class ParsedGstr1(BaseModel):
    invoices: list[Invoice]
    credit_notes: list[CreditNote]
    errors: list[RowError]


def parse_date_ddmmyyyy(value: str) -> date:
    """Strict dd-mm-yyyy parser for GSTR-1 date fields. Rejects ISO dates
    (yyyy-mm-dd) on purpose — GSTR-1 never uses them, and a silently-accepted
    ISO date in this field is almost always a transposed day/month bug."""
    match = DDMMYYYY.match(value)
    if not match:
        raise ValueError(f"'{value}' is not a valid date in dd-mm-yyyy format")
    day, month, year = (int(part) for part in match.groups())
    try:
        return date(year, month, day)
    except ValueError as exc:
        raise ValueError(f"'{value}' is not a real calendar date") from exc


def parse_date_iso(value: str) -> date:
    """Bank statements in this demo use ISO (yyyy-mm-dd) value dates."""
    if not ISO_DATE.match(value):
        raise ValueError(f"'{value}' is not a valid date in yyyy-mm-dd format")
    try:
        return datetime.strptime(value, "%Y-%m-%d").date()
    except ValueError as exc:
        raise ValueError(f"'{value}' is not a real calendar date") from exc


def normalize_narration(text: str) -> str:
    """Upper-cases and collapses whitespace/punctuation noise for fuzzy
    counterparty and invoice-reference matching. Keeps alphanumerics, spaces
    and hyphens - hyphens are kept (not blanked) because they carry meaning
    in both single references ('APX-0440') and batch ranges ('0404-0408')."""
    cleaned = re.sub(r"[^A-Za-z0-9 \-]", " ", text.upper())
    return re.sub(r"\s+", " ", cleaned).strip()


def detect_mode_and_utr(narration: str) -> tuple[BankMode, str | None, str]:
    """Splits a narration like 'NEFT/HDFC261129001234/APEX.../APX-0301' into
    (mode, utr, free_text). Falls back to UNKNOWN/None if the narration
    doesn't start with a recognised mode prefix (e.g. the fuzzy-only test
    row, which has no reference at all)."""
    match = NARRATION_PATTERN.match(narration.strip())
    if not match:
        return BankMode.UNKNOWN, None, narration
    mode_str, utr, rest = match.groups()
    mode = BankMode(mode_str)
    rule = UTR_RULES[mode]
    if not rule.match(utr):
        return BankMode.UNKNOWN, None, narration
    return mode, utr, rest


def parse_bank_csv_rows(rows: list[dict[str, str]]) -> ParsedBankFile:
    """`rows` is the already-DictReader'd CSV content:
    txn_id, value_date, narration, debit, credit, balance."""
    transactions: list[BankTransaction] = []
    errors: list[RowError] = []
    required_cols = {"txn_id", "value_date", "narration", "debit", "credit", "balance"}

    for row_number, row in enumerate(rows, start=1):
        missing = required_cols - row.keys()
        if missing:
            errors.append(RowError(row_number=row_number, message=f"Missing column(s): {', '.join(sorted(missing))}"))
            continue
        try:
            value_date = parse_date_iso(row["value_date"])
            debit = _parse_amount(row["debit"], "debit")
            credit = _parse_amount(row["credit"], "credit")
            balance = _parse_amount(row["balance"], "balance")
        except ValueError as exc:
            errors.append(RowError(row_number=row_number, message=str(exc)))
            continue

        if debit == 0 and credit == 0:
            errors.append(RowError(row_number=row_number, message="Row has no debit or credit amount"))
            continue

        mode, utr, rest = detect_mode_and_utr(row["narration"])
        transactions.append(
            BankTransaction(
                txn_id=row["txn_id"],
                value_date=value_date,
                narration=row["narration"],
                debit=debit,
                credit=credit,
                balance=balance,
                mode=mode,
                utr=utr,
                counterparty_guess=normalize_narration(rest),
            )
        )
    return ParsedBankFile(transactions=transactions, errors=errors)


def _parse_amount(raw: str, field_name: str) -> float:
    try:
        value = float(raw)
    except ValueError as exc:
        raise ValueError(f"'{raw}' in column '{field_name}' is not a number") from exc
    if value < 0:
        raise ValueError(f"Column '{field_name}' cannot be negative, got {raw}")
    return value


def parse_gstr1(data: dict[str, Any]) -> ParsedGstr1:
    supplier_gstin = data.get("gstin")
    invoices: list[Invoice] = []
    credit_notes: list[CreditNote] = []
    errors: list[RowError] = []

    if not supplier_gstin:
        errors.append(RowError(row_number=0, message="Missing top-level 'gstin' (the filer's GSTIN)"))
        return ParsedGstr1(invoices=[], credit_notes=[], errors=errors)

    row_number = 0
    for b2b_entry in data.get("b2b", []):
        buyer_gstin = b2b_entry.get("ctin")
        for inv in b2b_entry.get("inv", []):
            row_number += 1
            try:
                invoices.append(
                    Invoice(
                        invoice_no=inv["inum"],
                        buyer_gstin=buyer_gstin,
                        supplier_gstin=supplier_gstin,
                        invoice_date=parse_date_ddmmyyyy(inv["idt"]),
                        acceptance_date=parse_date_ddmmyyyy(inv["idt"]),
                        value=float(inv["val"]),
                    )
                )
            except (KeyError, ValueError) as exc:
                errors.append(RowError(row_number=row_number, message=f"Invoice '{inv.get('inum', '?')}': {exc}"))

    for cdnr_entry in data.get("cdnr", []):
        buyer_gstin = cdnr_entry.get("ctin")
        for note in cdnr_entry.get("nt", []):
            row_number += 1
            try:
                credit_notes.append(
                    CreditNote(
                        credit_note_no=note["nt_num"],
                        against_invoice_no=note["against_inum"],
                        buyer_gstin=buyer_gstin,
                        supplier_gstin=supplier_gstin,
                        note_date=parse_date_ddmmyyyy(note["ntdt"]),
                        value=float(note["val"]),
                    )
                )
            except (KeyError, ValueError) as exc:
                errors.append(RowError(row_number=row_number, message=f"Credit note '{note.get('nt_num', '?')}': {exc}"))

    return ParsedGstr1(invoices=invoices, credit_notes=credit_notes, errors=errors)


def parse_gstr1_bundle(filings: list[dict[str, Any]]) -> ParsedGstr1:
    """A real GSTR-1 has exactly one filer. The Upload page's drop zone
    accepts a bundle of filings - one per supplier - representing everything
    the aggregator has pulled together for this reconciliation run."""
    invoices: list[Invoice] = []
    credit_notes: list[CreditNote] = []
    errors: list[RowError] = []
    for filing in filings:
        parsed = parse_gstr1(filing)
        invoices.extend(parsed.invoices)
        credit_notes.extend(parsed.credit_notes)
        errors.extend(parsed.errors)
    return ParsedGstr1(invoices=invoices, credit_notes=credit_notes, errors=errors)
