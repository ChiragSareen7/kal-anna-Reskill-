"""Orchestrates repo + core.scoring into one buyer score. Shared by every
endpoint that needs a buyer's score: the score card, the leaderboard, the
supplier control center, and the reconciliation run's recomputation."""

from __future__ import annotations

from sqlalchemy.orm import Session

from app import repo
from app.core.scoring import compute_score
from app.db.models import BuyerRow
from app.db.seed_loader import BUYER_GSTIN as APEX_GSTIN
from app.schemas.config import AppConfig
from app.schemas.domain import BuyerScore


def visibility_for_buyer(session: Session, buyer_gstin: str) -> bool:
    """Apex is the only buyer with a PROVISIONAL->ESTABLISHED live-upload
    narrative, gated by demo_state. Every other buyer's score always uses
    all of its suppliers' data - there's no "stage" for them to be in."""
    if buyer_gstin != APEX_GSTIN:
        return True
    return repo.get_demo_stage(session) == "established"


def compute_buyer_score(session: Session, buyer: BuyerRow, config: AppConfig) -> BuyerScore:
    include_all = visibility_for_buyer(session, buyer.gstin)
    paid, open_ = repo.scoring_trails(session, buyer.gstin, config.demo_as_of_date, include_all_suppliers=include_all)
    return compute_score(
        buyer_gstin=buyer.gstin,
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
