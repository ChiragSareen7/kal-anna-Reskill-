"""Top-level entry point: raw contract text in, a fully extracted,
flagged and summarised ContractExtraction out. Pure function - no I/O,
no model, no randomness."""

from __future__ import annotations

from typing import Any

from app.core.contracts.extractors import (
    dates,
    money,
    obligations,
    parties,
    payment,
    penalties,
    requirements,
    signatures,
    termination,
)
from app.core.contracts.flags import build_flags
from app.core.contracts.normalise import normalise
from app.core.contracts.summary import build_summary
from app.core.contracts.types import ContractExtraction


def parse_contract(text: str, rules: dict[str, Any]) -> ContractExtraction:
    sentences = normalise(text)

    buyer_party = parties.extract_buyer(sentences, rules)
    supplier_party = parties.extract_supplier(sentences, rules)
    contract_date = dates.extract_contract_date(sentences, rules)
    scope = requirements.extract_scope(sentences, rules)
    term = dates.extract_term(sentences, rules)
    price = money.extract_price(sentences, rules)
    price_change_clause = money.extract_price_change_clause(sentences, rules)
    payment_terms = payment.extract_payment_terms(sentences, rules)
    interest_on_delay = payment.extract_interest_on_delay(sentences, rules)
    penalties_field = penalties.extract_penalties(sentences, rules)
    delivery_timeline = dates.extract_delivery_timeline(sentences, rules)
    supplier_obligations = obligations.extract_supplier_obligations(sentences, rules)
    buyer_obligations = obligations.extract_buyer_obligations(sentences, rules)
    requirements_list = requirements.extract_requirements(sentences, rules)
    termination_notice = termination.extract_termination_notice(sentences, rules)
    governing_law = termination.extract_governing_law(sentences, rules)
    dispute_resolution = termination.extract_dispute_resolution(sentences, rules)
    signatures_present = signatures.extract_signatures_present(sentences, rules)

    flags = build_flags(
        sentences=sentences,
        rules=rules,
        buyer_party=buyer_party,
        supplier_party=supplier_party,
        payment_terms=payment_terms,
        interest_on_delay=interest_on_delay,
        penalties=penalties_field,
        price_change_clause=price_change_clause,
        signatures_present=signatures_present,
        requirements=requirements_list,
    )

    summary = build_summary(
        rules=rules,
        buyer_party=buyer_party,
        supplier_party=supplier_party,
        contract_date=contract_date,
        scope=scope,
        term=term,
        price=price,
        price_change_clause=price_change_clause,
        payment_terms=payment_terms,
        interest_on_delay=interest_on_delay,
        penalties=penalties_field,
        delivery_timeline=delivery_timeline,
        termination_notice=termination_notice,
        governing_law=governing_law,
        dispute_resolution=dispute_resolution,
        signatures_present=signatures_present,
    )

    return ContractExtraction(
        buyer_party=buyer_party,
        supplier_party=supplier_party,
        contract_date=contract_date,
        scope=scope,
        term=term,
        price=price,
        price_change_clause=price_change_clause,
        payment_terms=payment_terms,
        interest_on_delay=interest_on_delay,
        penalties=penalties_field,
        delivery_timeline=delivery_timeline,
        supplier_obligations=supplier_obligations,
        buyer_obligations=buyer_obligations,
        requirements=requirements_list,
        termination_notice=termination_notice,
        governing_law=governing_law,
        dispute_resolution=dispute_resolution,
        signatures_present=signatures_present,
        flags=flags,
        summary=summary,
    )
