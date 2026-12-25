"""Transaction-date Udyam classification and scope-flag rules (research
guide Section 3.4 / 4.5, plan Section 7E)."""

from datetime import date

from app.core.tax import scope_flag_for
from app.core.udyam import classify_at
from app.schemas.domain import Activity, ScopeFlag, UdyamCacheRecord, UdyamType

REVIEW = ["TRADING"]
EXCLUDE = ["MEDIUM"]


def _record(enterprise_type: UdyamType, valid_from: date, valid_to: date | None, surrendered: bool = False) -> UdyamCacheRecord:
    return UdyamCacheRecord(
        gstin="29AAAAA0000A1Z5",
        enterprise_type=enterprise_type,
        activity=Activity.MANUFACTURING,
        nic_2digit="29",
        classification_year=valid_from.year,
        valid_from=valid_from,
        valid_to=valid_to,
        surrendered=surrendered,
    )


def test_classification_uses_the_transaction_date_not_today() -> None:
    records = [
        _record(UdyamType.SMALL, date(2025, 4, 1), date(2026, 8, 31)),
        _record(UdyamType.MEDIUM, date(2026, 9, 1), None),
    ]
    before = classify_at(records, "29AAAAA0000A1Z5", date(2026, 6, 1))
    after = classify_at(records, "29AAAAA0000A1Z5", date(2026, 10, 1))
    assert before.enterprise_type == UdyamType.SMALL
    assert after.enterprise_type == UdyamType.MEDIUM


def test_surrendered_registration_leaves_no_record_after_its_valid_to() -> None:
    records = [_record(UdyamType.MICRO, date(2025, 4, 1), date(2026, 10, 31), surrendered=True)]
    assert classify_at(records, "29AAAAA0000A1Z5", date(2026, 6, 1)) is not None
    assert classify_at(records, "29AAAAA0000A1Z5", date(2026, 11, 15)) is None


def test_trading_is_always_review_regardless_of_udyam_type() -> None:
    record = _record(UdyamType.MICRO, date(2025, 4, 1), None)
    flag = scope_flag_for(record, Activity.TRADING, REVIEW, EXCLUDE)
    assert flag == ScopeFlag.REVIEW


def test_medium_is_excluded() -> None:
    record = _record(UdyamType.MEDIUM, date(2025, 4, 1), None)
    flag = scope_flag_for(record, Activity.MANUFACTURING, REVIEW, EXCLUDE)
    assert flag == ScopeFlag.EXCLUDE


def test_unknown_classification_is_review_not_a_silent_include() -> None:
    flag = scope_flag_for(None, Activity.MANUFACTURING, REVIEW, EXCLUDE)
    assert flag == ScopeFlag.REVIEW


def test_micro_and_small_manufacturing_are_included() -> None:
    record = _record(UdyamType.MICRO, date(2025, 4, 1), None)
    assert scope_flag_for(record, Activity.MANUFACTURING, REVIEW, EXCLUDE) == ScopeFlag.INCLUDE
