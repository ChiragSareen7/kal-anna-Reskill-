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

    # Lead with a band-consistent headline insight so it never reads as a
    # contradiction next to the score stamp (e.g. a "slower this quarter"
    # caveat sitting right under a VERIFIED PROMPT PAYER stamp).
    if score.band == ScoreBand.PROMPT_PAYER:
        settlement = f"{score.median_days:.0f}-day" if score.median_days is not None else "fast"
        insights.append(
            f"Consistent {settlement} settlement across {score.n_invoices} bank-verified payments - "
            "a comparatively safe buyer for a larger order. No delay buffer needed on new quotes."
        )
    elif score.band == ScoreBand.HIGH_DELAY_RISK:
        insights.append(
            "This buyer sits in the highest-risk band. Treat any new order's payment terms as negotiable, "
            "not fixed, and price in a delay buffer."
        )

    if score.trend_90d_days is not None:
        if score.trend_90d_days >= TREND_NOTABLE_DAYS and score.band != ScoreBand.PROMPT_PAYER:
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
        if score.pct_within_45 < 0.3 and score.band != ScoreBand.HIGH_DELAY_RISK:
            insights.append(
                f"Only {score.pct_within_45 * 100:.0f}% of invoices make the {COMPLIANCE_WINDOW_DAYS}-day legal "
                "deadline. Most of this buyer's suppliers are financing it, whether they realise it or not."
            )
        elif score.pct_within_45 >= 0.8 and score.band != ScoreBand.PROMPT_PAYER:
            insights.append(
                f"{score.pct_within_45 * 100:.0f}% of invoices are paid within the {COMPLIANCE_WINDOW_DAYS}-day "
                "deadline - this buyer mostly honours the legal timeline."
            )

    if not insights:
        insights.append("No notable pattern yet - this buyer's payment behaviour has been steady.")

    return insights
