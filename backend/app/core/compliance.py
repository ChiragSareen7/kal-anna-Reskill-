"""Compliance Calendar (Phase 2, Round 1): status for a fixed compliance
item, computed purely from the frozen demo_as_of_date - never the real
clock. Pure function, no I/O.

    DONE       - marked done (with or without an uploaded document).
    OVERDUE    - due date has passed and it isn't done.
    DUE_SOON   - due within `due_soon_days` of today (inclusive) and isn't
                 done. Due today counts as due soon, not overdue.
    OK         - everything else.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date
from enum import StrEnum


class ComplianceStatus(StrEnum):
    OK = "OK"
    DUE_SOON = "DUE_SOON"
    OVERDUE = "OVERDUE"
    DONE = "DONE"


@dataclass(frozen=True)
class ComplianceItem:
    id: str
    owner_gstin: str
    type: str
    title: str
    due_date: date
    document_ref: str | None
    done: bool


def compliance_status(due_date: date, as_of: date, due_soon_days: int, done: bool) -> ComplianceStatus:
    if done:
        return ComplianceStatus.DONE
    days_left = (due_date - as_of).days
    if days_left < 0:
        return ComplianceStatus.OVERDUE
    if days_left <= due_soon_days:
        return ComplianceStatus.DUE_SOON
    return ComplianceStatus.OK


def days_until_due(due_date: date, as_of: date) -> int:
    """Positive = days left, negative = days overdue."""
    return (due_date - as_of).days


def next_due_item(items: list[ComplianceItem], as_of: date) -> ComplianceItem | None:
    """The soonest-due item that isn't already done, for the countdown
    strip - ties broken by id for determinism."""
    pending = [i for i in items if not i.done]
    if not pending:
        return None
    return min(pending, key=lambda i: (i.due_date, i.id))
