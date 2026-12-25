"""Deterministic, plain-language insight sentences derived from a
BuyerScore. Branded as "AI Insights" in the UI, but this is ordinary
rule-based logic over numbers the scoring engine already computed - no
model call, no randomness, same output every time for the same score.
Keeps faith with the "math decides" rule the rest of the app follows.
"""

from __future__ import annotations

from app.schemas.domain import BuyerScore, BuyerScoreConfidence, ScoreBand

COMPLIANCE_WINDOW_DAYS = 45
TREND_NOTABLE_DAYS = 3


def generate_insights(score: BuyerScore) -> list[str]:
    if score.confidence == BuyerScoreConfidence.PROVISIONAL:
        return [
            f"Only {score.n_suppliers} supplier(s) have shared data so far - not enough for a confident read yet. "
            "The band shown is a provisional, sector-average placeholder, not this buyer's real behaviour.",
        ]

    insights: list[str] = []

    if score.trend_90d_days is not None:
        if score.trend_90d_days >= TREND_NOTABLE_DAYS:
            insights.append(
                f"Payments have gotten {score.trend_90d_days:.0f} days slower over the last 90 days. "
                "Consider pricing in a larger buffer on new quotes until this turns around."
            )
        elif score.trend_90d_days <= -TREND_NOTABLE_DAYS:
            insights.append(
                f"Payments have gotten {abs(score.trend_90d_days):.0f} days faster over the last 90 days - "
                "a genuine improvement, not just noise."
            )

    if score.pct_within_45 is not None:
        if score.pct_within_45 < 0.3:
            insights.append(
                f"Only {score.pct_within_45 * 100:.0f}% of invoices make the {COMPLIANCE_WINDOW_DAYS}-day legal "
                "deadline. Most of this buyer's suppliers are financing it, whether they realise it or not."
            )
        elif score.pct_within_45 >= 0.8:
            insights.append(
                f"{score.pct_within_45 * 100:.0f}% of invoices are paid within the {COMPLIANCE_WINDOW_DAYS}-day "
                "deadline - this buyer mostly honours the legal timeline."
            )

    if score.band == ScoreBand.HIGH_DELAY_RISK:
        insights.append("This buyer sits in the highest-risk band. Treat any new order's payment terms as negotiable, not fixed.")
    elif score.band == ScoreBand.PROMPT_PAYER:
        insights.append("One of the faster payers in the data - a comparatively safe buyer for a larger order.")

    if not insights:
        insights.append("No notable pattern yet - this buyer's payment behaviour has been steady.")

    return insights
