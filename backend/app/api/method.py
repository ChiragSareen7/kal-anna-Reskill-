"""GET /api/method/metrics - Page 11's judge-credibility page: match rate
by confidence band on the hero/ground-truth set, score formula parameters,
legal basis, minimum-N rule."""

from __future__ import annotations

import csv
import io
import json
from pathlib import Path

from fastapi import APIRouter

from app.config import get_config
from app.core.parsers import parse_bank_csv_rows, parse_gstr1_bundle
from app.core.reconcile import run_reconciliation
from app.schemas.api import MethodMetricsResponse

router = APIRouter(prefix="/api/method", tags=["method"])
REPO_ROOT = Path(__file__).resolve().parents[3]
SEED_DIR = REPO_ROOT / "data" / "seed"


@router.get("/metrics", response_model=MethodMetricsResponse)
def metrics() -> MethodMetricsResponse:
    config = get_config()
    filings = json.loads((SEED_DIR / "gstr1_hero.json").read_text(encoding="utf-8"))
    csv_text = (SEED_DIR / "bank_hero.csv").read_text(encoding="utf-8")
    suppliers = json.loads((SEED_DIR / "suppliers.json").read_text(encoding="utf-8"))
    supplier_names = {s["gstin"]: s["name"] for s in suppliers}

    parsed_gstr1 = parse_gstr1_bundle(filings)
    parsed_bank = parse_bank_csv_rows(list(csv.DictReader(io.StringIO(csv_text))))
    result = run_reconciliation(parsed_gstr1.invoices, parsed_gstr1.credit_notes, parsed_bank.transactions, supplier_names)

    matched_invoice_nos = {m.invoice_no for m in result.matches}
    total_invoices = len(parsed_gstr1.invoices)
    match_rate_overall = len(matched_invoice_nos) / total_invoices if total_invoices else 0.0

    by_confidence: dict[str, list[str]] = {}
    for m in result.matches:
        by_confidence.setdefault(m.method.value, []).append(m.invoice_no)
    match_rate_by_confidence = {method: len(set(nos)) / total_invoices for method, nos in by_confidence.items()}

    return MethodMetricsResponse(
        match_rate_overall=round(match_rate_overall, 4),
        match_rate_by_confidence={k: round(v, 4) for k, v in match_rate_by_confidence.items()},
        score_params=config.score_params.model_dump(),
        legal_basis=config.statute.model_dump(),
        minimum_n=config.minimum_n.model_dump(),
        data_as_of=config.demo_as_of_date.isoformat(),
    )
