from datetime import date

from app.core.insights import generate_insights
from app.schemas.domain import BuyerScore, BuyerScoreConfidence, ScoreBand


def _score(**overrides) -> BuyerScore:
    base = dict(
        buyer_gstin="X",
        buyer_name="Test Buyer",
        score=474,
        band=ScoreBand.HIGH_DELAY_RISK,
        confidence=BuyerScoreConfidence.ESTABLISHED,
        n_suppliers=14,
        n_invoices=1240,
        median_days=85.0,
        p75_days=100.0,
        pct_within_45=0.18,
        trend_90d_days=7.0,
        as_of=date(2026, 12, 24),
        methodology_version="v1.0",
    )
    base.update(overrides)
    return BuyerScore(**base)


def test_provisional_gives_a_single_honest_caveat() -> None:
    insights = generate_insights(_score(confidence=BuyerScoreConfidence.PROVISIONAL, n_suppliers=3))
    assert len(insights) == 1
    assert "provisional" in insights[0].lower()


def test_worsening_trend_is_flagged() -> None:
    insights = generate_insights(_score(trend_90d_days=9.0))
    assert any("slower" in i for i in insights)


def test_improving_trend_is_flagged() -> None:
    insights = generate_insights(_score(trend_90d_days=-6.0))
    assert any("faster" in i for i in insights)


def test_prompt_payer_gets_a_positive_note() -> None:
    insights = generate_insights(_score(band=ScoreBand.PROMPT_PAYER, trend_90d_days=0.0, pct_within_45=0.9))
    assert any("safe" in i.lower() for i in insights)
