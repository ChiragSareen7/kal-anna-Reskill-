"""Scoring engine tests: minimum-N gating and the shape of the calibration."""

from datetime import date

from app.core.scoring import OpenTrail, PaidTrail, compute_score
from app.schemas.domain import BuyerScoreConfidence, ScoreBand

AS_OF = date(2026, 12, 24)
COMMON_KWARGS = dict(
    half_life_days=180,
    supplier_weight_cap=0.30,
    shrinkage_k=10,
    score_min=300,
    score_max=900,
    sector_prior_score=540,
    min_suppliers=5,
    min_invoices=30,
    methodology_version="v1.0",
)


def test_below_minimum_n_is_provisional_at_sector_prior() -> None:
    trails = [PaidTrail(f"S{i}", 10_00_000, 40, AS_OF) for i in range(3)]
    score = compute_score("B", "Buyer", trails, [], AS_OF, **COMMON_KWARGS)
    assert score.confidence == BuyerScoreConfidence.PROVISIONAL
    assert score.score == 540
    assert score.n_suppliers == 3


def test_fast_payer_scores_high_and_slow_payer_scores_low() -> None:
    def build(days: float):
        trails = [PaidTrail(f"S{i % 6}", 10_00_000, days, AS_OF) for i in range(60)]
        return compute_score("B", "Buyer", trails, [], AS_OF, **COMMON_KWARGS)

    fast = build(20)
    slow = build(120)
    assert fast.score > slow.score
    assert fast.band == ScoreBand.PROMPT_PAYER
    assert slow.band == ScoreBand.HIGH_DELAY_RISK


def test_single_supplier_cannot_dominate_the_score() -> None:
    dominant = [PaidTrail("WHALE", 1_00_00_000, 20, AS_OF) for _ in range(50)]
    everyone_else = [PaidTrail(f"S{i}", 5_00_000, 100, AS_OF) for i in range(10)]
    with_whale = compute_score("B", "Buyer", dominant + everyone_else, [], AS_OF, **COMMON_KWARGS)
    without_whale = compute_score("B", "Buyer", everyone_else * 6, [], AS_OF, **COMMON_KWARGS)
    # 50 fast (20-day) trails from one supplier, capped to 30% of total
    # weight, can't drag the median away from the 10 other suppliers' slow
    # (100-day) trails - the score should barely move, not jump toward "fast".
    assert abs(with_whale.score - without_whale.score) <= 20
