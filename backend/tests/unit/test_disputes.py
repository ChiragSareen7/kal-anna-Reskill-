from datetime import date, datetime

import pytest

from app.core.disputes import (
    DisputeActor,
    DisputeEvent,
    DisputeEventType,
    DisputeStatus,
    EventOrderError,
    EventTextTooLongError,
    days_open,
    days_since_last_event,
    dispute_status,
    escape_event_text,
    validate_new_event,
)

AS_OF = date(2026, 12, 24)


def _event(day: str, type_: DisputeEventType, actor: DisputeActor = DisputeActor.SUPPLIER, text: str = "x") -> DisputeEvent:
    return DisputeEvent(timestamp=datetime.fromisoformat(day), actor=actor, type=type_, text=text)


def test_empty_timeline_is_open_with_zero_ages() -> None:
    assert dispute_status([]) == DisputeStatus.OPEN
    assert days_open([], AS_OF) == 0
    assert days_since_last_event([], AS_OF) == 0


def test_status_is_open_with_only_a_raised_event() -> None:
    events = [_event("2026-12-01T10:00:00", DisputeEventType.RAISED)]
    assert dispute_status(events) == DisputeStatus.OPEN


def test_status_is_escalated_after_an_escalation_event() -> None:
    events = [
        _event("2026-12-01T10:00:00", DisputeEventType.RAISED),
        _event("2026-12-05T10:00:00", DisputeEventType.ESCALATED),
    ]
    assert dispute_status(events) == DisputeStatus.ESCALATED


def test_status_is_closed_when_the_most_recent_event_is_closed() -> None:
    events = [
        _event("2026-12-01T10:00:00", DisputeEventType.RAISED),
        _event("2026-12-05T10:00:00", DisputeEventType.ESCALATED),
        _event("2026-12-10T10:00:00", DisputeEventType.CLOSED),
    ]
    assert dispute_status(events) == DisputeStatus.CLOSED


def test_status_reads_by_timestamp_order_not_list_order() -> None:
    # Appended out of chronological order in the list, but the CLOSED event
    # is still genuinely the most recent by timestamp.
    events = [
        _event("2026-12-10T10:00:00", DisputeEventType.CLOSED),
        _event("2026-12-01T10:00:00", DisputeEventType.RAISED),
    ]
    assert dispute_status(events) == DisputeStatus.CLOSED


def test_days_open_counts_to_as_of_when_still_running() -> None:
    events = [_event("2026-12-01T10:00:00", DisputeEventType.RAISED)]
    assert days_open(events, AS_OF) == 23


def test_days_open_stops_at_the_closed_event_not_as_of() -> None:
    events = [
        _event("2026-12-01T10:00:00", DisputeEventType.RAISED),
        _event("2026-12-04T10:00:00", DisputeEventType.CLOSED),
    ]
    assert days_open(events, AS_OF) == 3


def test_days_since_last_event() -> None:
    events = [
        _event("2026-12-01T10:00:00", DisputeEventType.RAISED),
        _event("2026-12-20T10:00:00", DisputeEventType.RESPONSE),
    ]
    assert days_since_last_event(events, AS_OF) == 4


def test_validate_new_event_rejects_a_timestamp_before_the_last_event() -> None:
    events = [_event("2026-12-10T10:00:00", DisputeEventType.RAISED)]
    with pytest.raises(EventOrderError):
        validate_new_event(events, datetime.fromisoformat("2026-12-05T10:00:00"), "too early")


def test_validate_new_event_accepts_a_later_timestamp() -> None:
    events = [_event("2026-12-10T10:00:00", DisputeEventType.RAISED)]
    validate_new_event(events, datetime.fromisoformat("2026-12-11T10:00:00"), "fine")  # no raise


def test_validate_new_event_accepts_the_same_timestamp() -> None:
    events = [_event("2026-12-10T10:00:00", DisputeEventType.RAISED)]
    validate_new_event(events, datetime.fromisoformat("2026-12-10T10:00:00"), "same instant")  # no raise


def test_validate_new_event_rejects_text_over_the_length_limit() -> None:
    with pytest.raises(EventTextTooLongError):
        validate_new_event([], datetime.fromisoformat("2026-12-10T10:00:00"), "x" * 501)


def test_validate_new_event_accepts_text_at_exactly_the_limit() -> None:
    validate_new_event([], datetime.fromisoformat("2026-12-10T10:00:00"), "x" * 500)  # no raise


def test_escape_event_text_neutralises_html() -> None:
    escaped = escape_event_text('<script>alert("x")</script> & "quoted"')
    assert "<script>" not in escaped
    assert "&lt;script&gt;" in escaped
    assert "&amp;" in escaped
