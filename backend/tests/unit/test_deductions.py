from app.core.deductions import DeductionCandidate, DeductionClass, compute_deductions

TOLERANCE = 25.0
KEYWORDS = ("short", "penalty", "debit", "recovery", "LD", "rejection")


def _candidate(**overrides) -> DeductionCandidate:
    base = dict(
        invoice_no="INV/001",
        buyer_gstin="09BUYER0000001ZZ",
        buyer_name="Test Buyer",
        supplier_gstin="09SUPPLIER000ZZZ",
        expected_credit=1_00_000.0,
        actual_credited=1_00_000.0,
    )
    base.update(overrides)
    return DeductionCandidate(**base)


def test_fully_paid_invoice_produces_no_row() -> None:
    rows = compute_deductions([_candidate()], TOLERANCE, KEYWORDS)
    assert rows == []


def test_shortfall_within_tolerance_produces_no_row() -> None:
    rows = compute_deductions([_candidate(actual_credited=1_00_000.0 - 10.0)], TOLERANCE, KEYWORDS)
    assert rows == []


def test_tds_shortfall_is_tds_explained() -> None:
    candidate = _candidate(actual_credited=98_000.0, tds_pct_applied=0.02)
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert len(rows) == 1
    assert rows[0].deduction_class == DeductionClass.TDS_EXPLAINED
    assert rows[0].shortfall == 2_000.0


def test_credit_note_shortfall_is_credit_note_explained() -> None:
    candidate = _candidate(
        actual_credited=95_000.0,
        credit_note_refs=("CN/001",),
        credit_note_total=5_000.0,
    )
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert len(rows) == 1
    assert rows[0].deduction_class == DeductionClass.CREDIT_NOTE_EXPLAINED
    assert "CN/001" in rows[0].explanation


def test_narrated_keyword_is_narrated_deduction() -> None:
    candidate = _candidate(actual_credited=97_000.0, narration="NEFT/PENALTY FOR LATE DELIVERY")
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert len(rows) == 1
    assert rows[0].deduction_class == DeductionClass.NARRATED_DEDUCTION


def test_narration_keyword_match_is_case_insensitive() -> None:
    candidate = _candidate(actual_credited=97_000.0, narration="neft/short payment adjustment")
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert rows[0].deduction_class == DeductionClass.NARRATED_DEDUCTION


def test_unexplained_gap_with_no_tds_note_or_narration() -> None:
    candidate = _candidate(actual_credited=90_000.0, narration="NEFT/ROUTINE TRANSFER")
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert len(rows) == 1
    assert rows[0].deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL


def test_unexplained_total_is_computed_from_rows_not_hand_typed() -> None:
    candidates = [
        _candidate(invoice_no="A", actual_credited=90_000.0),  # unexplained, 10,000 shortfall
        _candidate(invoice_no="B", actual_credited=80_000.0, expected_credit=1_00_000.0),  # unexplained, 20,000
        _candidate(invoice_no="C", actual_credited=98_000.0, tds_pct_applied=0.02),  # TDS-explained
    ]
    rows = compute_deductions(candidates, TOLERANCE, KEYWORDS)
    unexplained_total = sum(r.shortfall for r in rows if r.deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL)
    assert unexplained_total == 30_000.0


def test_tds_rate_mismatch_falls_through_to_unexplained() -> None:
    # tds_pct_applied is recorded but doesn't actually account for the gap -
    # should not be wrongly classified as TDS_EXPLAINED.
    candidate = _candidate(actual_credited=50_000.0, tds_pct_applied=0.02)
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert rows[0].deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL


def test_caller_is_responsible_for_excluding_never_matched_invoices() -> None:
    # compute_deductions() has no notion of "never credited anything" vs
    # "credited less than expected" - a candidate with actual_credited=0.0
    # still produces an UNEXPLAINED_SHORTFALL row. Callers (the API layer,
    # the golden-file test) must only build candidates for invoices that
    # actually appear in at least one match/credited amount - an invoice
    # that's simply still unpaid is not this module's concern.
    candidate = _candidate(actual_credited=0.0)
    rows = compute_deductions([candidate], TOLERANCE, KEYWORDS)
    assert len(rows) == 1
    assert rows[0].deduction_class == DeductionClass.UNEXPLAINED_SHORTFALL
