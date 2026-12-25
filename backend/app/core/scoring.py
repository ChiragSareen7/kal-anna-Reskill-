"""Payer score engine (plan Section 7E, Phase 4): turns a set of matched
(and still-open) invoices for one buyer into a 300-900 score, with the
honesty rules built in - time decay, a supplier concentration cap so one
cooperative supplier can't swing the score, shrinkage toward a sector prior
when data is thin, and a hard minimum-N gate before any public number.
"""

from __future__ import annotations

import math
from dataclasses import dataclass
from datetime import date, timedelta

from app.schemas.domain import BuyerScore, BuyerScoreConfidence, ScoreBand

COMPLIANCE_WINDOW_DAYS = 45

# Sigmoid calibration (plan Section 7E: "100% within 45 days is near 850+,
# median 84 days lands in the 400s to 500s"). Solving the sigmoid for both
# anchor points (composite_days=45 -> 850, composite_days=84 -> 482) gives
# this midpoint/steepness pair - see docs/BUILD_NOTES.md for the derivation.
SIGMOID_MIDPOINT_DAYS = 73.9
SIGMOID_STEEPNESS = 0.0829


@dataclass
class PaidTrail:
    """One fully-paid invoice: how long it took, who it was, how big it was."""

    supplier_gstin: str
    invoice_value: float
    days_to_pay: float
    paid_date: date


@dataclass
class OpenTrail:
    """A still-unpaid invoice. Right-censored: we know it has taken at least
    `days_elapsed` so far, but not its final days-to-pay."""

    supplier_gstin: str
    invoice_value: float
    days_elapsed: float


def time_decay_weight(age_days: float, half_life_days: int) -> float:
    return float(0.5 ** (age_days / half_life_days))


def _value_weight(invoice_value: float) -> float:
    return math.log(1 + max(0.0, invoice_value))


def _cap_supplier_weights(
    weights_by_supplier: dict[str, float],
    cap_fraction: float,
) -> dict[str, float]:
    """No single supplier may contribute more than `cap_fraction` of the
    total weight (plan's anti-gaming rule). Excess weight is proportionally
    redistributed to every other supplier."""
    total = sum(weights_by_supplier.values())
    if total <= 0:
        return weights_by_supplier
    capped = dict(weights_by_supplier)
    for _ in range(len(capped)):  # a few passes converge; small N in practice
        total = sum(capped.values())
        cap_value = cap_fraction * total
        over = {gstin: w for gstin, w in capped.items() if w > cap_value}
        if not over:
            break
        excess = sum(w - cap_value for w in over.values())
        for gstin in over:
            capped[gstin] = cap_value
        under_total = sum(w for gstin, w in capped.items() if gstin not in over)
        if under_total <= 0:
            break
        for gstin, w in capped.items():
            if gstin not in over:
                capped[gstin] = w + excess * (w / under_total)
    return capped


def weighted_percentile(values_weights: list[tuple[float, float]], percentile: float) -> float:
    """Weighted percentile (0-100) by stable-sorted cumulative weight."""
    if not values_weights:
        return 0.0
    ordered = sorted(values_weights, key=lambda pair: pair[0])
    total = sum(w for _, w in ordered)
    if total <= 0:
        return ordered[-1][0]
    target = total * percentile / 100
    cumulative = 0.0
    for value, weight in ordered:
        cumulative += weight
        if cumulative >= target:
            return value
    return ordered[-1][0]


def _sigmoid_to_range(x: float, score_min: int, score_max: int, midpoint: float, steepness: float) -> int:
    span = score_max - score_min
    sigmoid = 1 / (1 + math.exp(steepness * (x - midpoint)))
    return round(score_min + span * sigmoid)


def compute_score(
    buyer_gstin: str,
    buyer_name: str,
    paid_trails: list[PaidTrail],
    open_trails: list[OpenTrail],
    as_of: date,
    half_life_days: int,
    supplier_weight_cap: float,
    shrinkage_k: int,
    score_min: int,
    score_max: int,
    sector_prior_score: int,
    min_suppliers: int,
    min_invoices: int,
    methodology_version: str,
) -> BuyerScore:
    n_suppliers = len({t.supplier_gstin for t in paid_trails} | {t.supplier_gstin for t in open_trails})
    n_invoices = len(paid_trails) + len(open_trails)

    if not paid_trails or n_suppliers < min_suppliers or n_invoices < min_invoices:
        return BuyerScore(
            buyer_gstin=buyer_gstin,
            buyer_name=buyer_name,
            score=sector_prior_score,
            band=_band_for(sector_prior_score),
            confidence=BuyerScoreConfidence.PROVISIONAL,
            n_suppliers=n_suppliers,
            n_invoices=n_invoices,
            as_of=as_of,
            methodology_version=methodology_version,
        )

    raw_weights = [
        (trail.supplier_gstin, time_decay_weight((as_of - trail.paid_date).days, half_life_days)
         * _value_weight(trail.invoice_value), trail.days_to_pay)
        for trail in paid_trails
    ]

    supplier_totals: dict[str, float] = {}
    for gstin, w, _ in raw_weights:
        supplier_totals[gstin] = supplier_totals.get(gstin, 0.0) + w
    capped_totals = _cap_supplier_weights(supplier_totals, supplier_weight_cap)
    scale = {
        gstin: (capped_totals[gstin] / supplier_totals[gstin]) if supplier_totals[gstin] > 0 else 1.0
        for gstin in supplier_totals
    }
    adjusted_weighted_days = [(days, w * scale[gstin]) for gstin, w, days in raw_weights]

    median_days = weighted_percentile(adjusted_weighted_days, 50)
    p75_days = weighted_percentile(adjusted_weighted_days, 75)
    total_weight = sum(w for _, w in adjusted_weighted_days)
    within_45_weight = sum(w for days, w in adjusted_weighted_days if days <= COMPLIANCE_WINDOW_DAYS)
    pct_within_45 = within_45_weight / total_weight if total_weight > 0 else 0.0

    cutoff = as_of - timedelta(days=90)
    recent = [t.days_to_pay for t in paid_trails if t.paid_date >= cutoff]
    older = [t.days_to_pay for t in paid_trails if t.paid_date < cutoff]
    trend_90d_days = (
        (sum(recent) / len(recent)) - (sum(older) / len(older)) if recent and older else 0.0
    )

    open_ageing_penalty = 0.0
    if open_trails:
        avg_open_age = sum(t.days_elapsed for t in open_trails) / len(open_trails)
        open_ageing_penalty = max(0.0, avg_open_age - COMPLIANCE_WINDOW_DAYS) * 0.15

    posterior_median = (n_invoices * median_days + shrinkage_k * COMPLIANCE_WINDOW_DAYS) / (n_invoices + shrinkage_k)
    composite_days = posterior_median + open_ageing_penalty

    score = _sigmoid_to_range(
        composite_days, score_min, score_max, midpoint=SIGMOID_MIDPOINT_DAYS, steepness=SIGMOID_STEEPNESS
    )
    score = max(score_min, min(score_max, score))

    return BuyerScore(
        buyer_gstin=buyer_gstin,
        buyer_name=buyer_name,
        score=score,
        band=_band_for(score),
        confidence=BuyerScoreConfidence.ESTABLISHED,
        n_suppliers=n_suppliers,
        n_invoices=n_invoices,
        median_days=round(median_days, 1),
        p75_days=round(p75_days, 1),
        pct_within_45=round(pct_within_45, 4),
        trend_90d_days=round(trend_90d_days, 1),
        as_of=as_of,
        methodology_version=methodology_version,
    )


def _band_for(score: int) -> ScoreBand:
    if score >= 700:
        return ScoreBand.PROMPT_PAYER
    if score >= 550:
        return ScoreBand.MODERATE_RISK
    return ScoreBand.HIGH_DELAY_RISK
