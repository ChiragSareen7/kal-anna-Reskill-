"""Transaction-date Udyam classification lookup (plan Section 7E / research
guide Section 4.5): a supplier's size must be judged as of the transaction
date, not today, so a buyer cannot hide late payments by pressuring a
supplier to change its registered size after the fact. Pure lookup, no I/O.
"""

from __future__ import annotations

from datetime import date

from app.schemas.domain import UdyamCacheRecord


def classify_at(records: list[UdyamCacheRecord], gstin: str, txn_date: date) -> UdyamCacheRecord | None:
    """Returns the Udyam record covering txn_date for this GSTIN, or None if
    no record covers that date (unknown classification — a data-quality gap,
    not an assumption of exclusion)."""
    candidates = [r for r in records if r.gstin == gstin and r.valid_from <= txn_date]
    covering = [r for r in candidates if r.valid_to is None or txn_date <= r.valid_to]
    if not covering:
        return None
    return max(covering, key=lambda r: r.valid_from)
