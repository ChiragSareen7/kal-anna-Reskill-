"""GET /api/buyers and GET /api/buyers/{gstin}/score - Page 04/06's score
card, honest about PROVISIONAL vs ESTABLISHED and the minimum-N gate."""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app import repo
from app.config import get_config
from app.core.scoring import compute_score
from app.db.session import get_db
from app.schemas.api import BuyerScoreWithHistogram, HistogramBucket
from app.schemas.domain import Buyer

HISTOGRAM_BUCKETS = [(0, 15), (15, 30), (30, 45), (45, 60), (60, 90), (90, 120), (120, None)]


def _bucket_label(lo: int, hi: int | None) -> str:
    return f"{lo}-{hi}" if hi is not None else f"{lo}+"


def _build_histogram(days_to_pay: list[float]) -> list[HistogramBucket]:
    buckets = []
    for lo, hi in HISTOGRAM_BUCKETS:
        count = sum(1 for d in days_to_pay if d >= lo and (hi is None or d < hi))
        buckets.append(HistogramBucket(label=_bucket_label(lo, hi), count=count))
    return buckets

router = APIRouter(prefix="/api/buyers", tags=["buyers"])


@router.get("", response_model=list[Buyer])
def list_buyers(session: Session = Depends(get_db)) -> list[Buyer]:
    return [Buyer(gstin=b.gstin, name=b.name, location=b.location, sector=b.sector) for b in repo.list_buyers(session)]


@router.get("/{gstin}/score", response_model=BuyerScoreWithHistogram)
def buyer_score(gstin: str, session: Session = Depends(get_db)) -> BuyerScoreWithHistogram:
    buyer = repo.get_buyer(session, gstin)
    if buyer is None:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_ENOUGH_DATA", "message": "Not enough verified data. Score available after 3 suppliers.", "details": []},
        )
    config = get_config()
    stage = repo.get_demo_stage(session)
    paid, open_ = repo.scoring_trails(session, gstin, config.demo_as_of_date, include_all_suppliers=(stage == "established"))
    score = compute_score(
        buyer_gstin=gstin,
        buyer_name=buyer.name,
        paid_trails=paid,
        open_trails=open_,
        as_of=config.demo_as_of_date,
        half_life_days=config.score_params.half_life_days,
        supplier_weight_cap=config.score_params.supplier_weight_cap,
        shrinkage_k=config.score_params.shrinkage_k,
        score_min=config.score_params.score_min,
        score_max=config.score_params.score_max,
        sector_prior_score=config.score_params.sector_prior_score,
        min_suppliers=config.minimum_n.suppliers,
        min_invoices=config.minimum_n.invoices,
        methodology_version=config.methodology_version,
    )
    histogram = _build_histogram([p.days_to_pay for p in paid])
    return BuyerScoreWithHistogram(score=score, histogram=histogram)
