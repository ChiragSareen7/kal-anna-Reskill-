from datetime import date

from app.core.compliance import ComplianceItem, ComplianceStatus, compliance_status, next_due_item

AS_OF = date(2026, 12, 24)
DUE_SOON_DAYS = 30


def test_due_today_is_due_soon_not_overdue() -> None:
    assert compliance_status(AS_OF, AS_OF, DUE_SOON_DAYS, done=False) == ComplianceStatus.DUE_SOON


def test_due_in_exactly_30_days_is_due_soon() -> None:
    due = date(2027, 1, 23)  # 30 days after 2026-12-24
    assert compliance_status(due, AS_OF, DUE_SOON_DAYS, done=False) == ComplianceStatus.DUE_SOON


def test_due_in_31_days_is_ok() -> None:
    due = date(2027, 1, 24)  # 31 days after 2026-12-24
    assert compliance_status(due, AS_OF, DUE_SOON_DAYS, done=False) == ComplianceStatus.OK


def test_overdue_by_one_day_is_overdue() -> None:
    due = date(2026, 12, 23)
    assert compliance_status(due, AS_OF, DUE_SOON_DAYS, done=False) == ComplianceStatus.OVERDUE


def test_done_wins_over_overdue() -> None:
    due = date(2026, 1, 1)  # long overdue
    assert compliance_status(due, AS_OF, DUE_SOON_DAYS, done=True) == ComplianceStatus.DONE


def test_comfortably_ok() -> None:
    due = date(2027, 6, 1)
    assert compliance_status(due, AS_OF, DUE_SOON_DAYS, done=False) == ComplianceStatus.OK


def test_next_due_item_skips_done_and_breaks_ties_by_id() -> None:
    items = [
        ComplianceItem("c2", "G1", "UDYAM", "Done early", date(2026, 12, 1), None, done=True),
        ComplianceItem("c3", "G1", "GST_RETURN", "Soonest pending", date(2026, 12, 25), None, done=False),
        ComplianceItem("c1", "G1", "ISO_CERT", "Later pending", date(2027, 1, 1), None, done=False),
    ]
    result = next_due_item(items, AS_OF)
    assert result is not None
    assert result.id == "c3"


def test_next_due_item_is_none_when_everything_is_done() -> None:
    items = [ComplianceItem("c1", "G1", "UDYAM", "Done", date(2026, 12, 1), None, done=True)]
    assert next_due_item(items, AS_OF) is None
