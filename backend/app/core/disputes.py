"""Shared Dispute Timeline (Phase 2, Round 2): both parties append events to
one shared, ordered timeline. Pure functions only - status, age and
validation are all computed from the event list and the frozen
demo_as_of_date, never stored or guessed.
"""

from __future__ import annotations

import html
from dataclasses import dataclass
from datetime import date, datetime
from enum import StrEnum

MAX_EVENT_TEXT_LENGTH = 500


class DisputeEventType(StrEnum):
    RAISED = "RAISED"
    RESPONSE = "RESPONSE"
    EVIDENCE_ADDED = "EVIDENCE_ADDED"
    MEETING = "MEETING"
    PAYMENT = "PAYMENT"
    ESCALATED = "ESCALATED"
    CLOSED = "CLOSED"


class DisputeActor(StrEnum):
    SUPPLIER = "SUPPLIER"
    BUYER = "BUYER"


class DisputeStatus(StrEnum):
    OPEN = "OPEN"
    ESCALATED = "ESCALATED"
    CLOSED = "CLOSED"


class EventOrderError(ValueError):
    """A new event's timestamp precedes the timeline's most recent event."""


class EventTextTooLongError(ValueError):
    """An event's text exceeds MAX_EVENT_TEXT_LENGTH."""


@dataclass(frozen=True)
class DisputeEvent:
    timestamp: datetime
    actor: DisputeActor
    type: DisputeEventType
    text: str
    attachment_ref: str | None = None


def _ordered(events: list[DisputeEvent]) -> list[DisputeEvent]:
    return sorted(events, key=lambda e: e.timestamp)


def dispute_status(events: list[DisputeEvent]) -> DisputeStatus:
    """CLOSED if the most recent event (by timestamp) is a CLOSED event;
    ESCALATED if any event in the timeline is an ESCALATED event and the
    timeline isn't closed; OPEN otherwise."""
    if not events:
        return DisputeStatus.OPEN
    ordered = _ordered(events)
    if ordered[-1].type == DisputeEventType.CLOSED:
        return DisputeStatus.CLOSED
    if any(e.type == DisputeEventType.ESCALATED for e in ordered):
        return DisputeStatus.ESCALATED
    return DisputeStatus.OPEN


def days_open(events: list[DisputeEvent], as_of: date) -> int:
    """Days between the first event and either the CLOSED event (if the
    dispute is closed) or `as_of` (if it's still running)."""
    if not events:
        return 0
    ordered = _ordered(events)
    first_day = ordered[0].timestamp.date()
    end_day = ordered[-1].timestamp.date() if ordered[-1].type == DisputeEventType.CLOSED else as_of
    return (end_day - first_day).days


def days_since_last_event(events: list[DisputeEvent], as_of: date) -> int:
    if not events:
        return 0
    return (as_of - _ordered(events)[-1].timestamp.date()).days


def validate_new_event(events: list[DisputeEvent], timestamp: datetime, text: str) -> None:
    """Raises EventOrderError or EventTextTooLongError with a readable
    message; returns None if the new event is acceptable to append."""
    if len(text) > MAX_EVENT_TEXT_LENGTH:
        raise EventTextTooLongError(
            f"Event text is {len(text)} characters long; the limit is {MAX_EVENT_TEXT_LENGTH}."
        )
    if events:
        last = _ordered(events)[-1]
        if timestamp < last.timestamp:
            raise EventOrderError(
                f"This event is timestamped {timestamp.isoformat()}, which is earlier than the "
                f"most recent event on this timeline ({last.timestamp.isoformat()}). "
                "Events must be added in chronological order."
            )


def escape_event_text(text: str) -> str:
    """HTML-escape event text before it's ever shown on a page - every
    event's text is free-form input from either party."""
    return html.escape(text)
