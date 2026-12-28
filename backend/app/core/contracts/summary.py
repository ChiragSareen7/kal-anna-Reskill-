"""Fills a fixed template with the extracted fields - no generated prose,
just string substitution. The template itself lives in
config/contract_rules.json so wording changes don't need a code change."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from app.core.contracts.types import Confidence, ExtractedField


def _display(field: ExtractedField, rules: dict[str, Any], formatter: Callable[[Any], str] | None = None) -> str:
    if field.confidence == Confidence.MISSING or field.value is None:
        return str(rules["summary_missing_placeholder"])
    text = formatter(field.value) if formatter is not None else str(field.value)
    # Whole-sentence values already end with their own full stop; the
    # template adds its own right after, so strip one to avoid "..".
    return text[:-1] if text.endswith(".") else text


def _format_price(value: float) -> str:
    return f"₹{value:,.2f}"


def _format_payment_terms(value: dict[str, Any]) -> str:
    trigger_label = {"invoice": "invoice date", "acceptance": "acceptance date", "unspecified": "an unspecified event"}
    return f"{value['days']} days from the {trigger_label.get(value['trigger'], value['trigger'])}"


def _format_interest(value: dict[str, Any]) -> str:
    return f"{value['rate_pct']}% per {value['period']}"


def _format_penalties(value: dict[str, Any]) -> str:
    return "present, capped" if value["capped"] else "present, uncapped"


def _format_price_change(value: str) -> str:
    return "unilateral - the price can change without the other party's written consent" if value == "unilateral" else "requires mutual written consent"


def _format_bool(value: bool) -> str:
    return "yes" if value else "no"


def build_summary(
    *,
    rules: dict[str, Any],
    buyer_party: ExtractedField,
    supplier_party: ExtractedField,
    contract_date: ExtractedField,
    scope: ExtractedField,
    term: ExtractedField,
    price: ExtractedField,
    price_change_clause: ExtractedField,
    payment_terms: ExtractedField,
    interest_on_delay: ExtractedField,
    penalties: ExtractedField,
    delivery_timeline: ExtractedField,
    termination_notice: ExtractedField,
    governing_law: ExtractedField,
    dispute_resolution: ExtractedField,
    signatures_present: ExtractedField,
) -> str:
    contract_date_clause = f", dated {contract_date.value}" if contract_date.confidence != Confidence.MISSING else ""
    price_change_suffix = (
        f" ({_format_price_change(price_change_clause.value)})" if price_change_clause.confidence != Confidence.MISSING else ""
    )

    return str(rules["summary_template"]).format(
        buyer=_display(buyer_party, rules),
        supplier=_display(supplier_party, rules),
        contract_date_clause=contract_date_clause,
        scope=_display(scope, rules),
        term=_display(term, rules),
        price=_display(price, rules, _format_price),
        price_change_clause=price_change_suffix,
        payment_terms=_display(payment_terms, rules, _format_payment_terms),
        interest_on_delay=_display(interest_on_delay, rules, _format_interest),
        penalties=_display(penalties, rules, _format_penalties),
        delivery_timeline=_display(delivery_timeline, rules),
        termination_notice=_display(termination_notice, rules),
        governing_law=_display(governing_law, rules),
        dispute_resolution=_display(dispute_resolution, rules),
        signatures_present=_display(signatures_present, rules, _format_bool),
    )
