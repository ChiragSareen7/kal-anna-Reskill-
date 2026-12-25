"""Small chart-shaping helpers shared by the Supplier Control Center and
Buyer Center overview endpoints. Pure functions over already-fetched rows -
no I/O, just reshaping for Recharts on the frontend."""

from __future__ import annotations

from collections import defaultdict
from datetime import date

from app.db.models import InvoiceRow


def monthly_paid_trend(rows: list[InvoiceRow]) -> list[dict]:
    """Sums paid invoice values by calendar month (of paid_date), sorted
    chronologically. Returns [{"month": "2026-08", "amount": 1234.0}, ...]."""
    totals: dict[str, float] = defaultdict(float)
    for row in rows:
        if row.status == "PAID" and row.paid_date is not None:
            key = row.paid_date.strftime("%Y-%m")
            totals[key] += row.value
    return [{"month": month, "amount": round(amount, 2)} for month, amount in sorted(totals.items())]


def average_days_to_pay(rows: list[InvoiceRow]) -> float | None:
    paid = [row for row in rows if row.status == "PAID" and row.paid_date is not None]
    if not paid:
        return None
    total_days = sum((row.paid_date - row.acceptance_date).days for row in paid)  # type: ignore[operator]
    return round(total_days / len(paid), 1)


def latest_payment_date(rows: list[InvoiceRow]) -> date | None:
    paid_dates = [row.paid_date for row in rows if row.paid_date is not None]
    return max(paid_dates) if paid_dates else None
