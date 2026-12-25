"""POST /api/reconcile/run executes the live demo moment: parse the
uploaded (or hero-sample) GSTR-1 bundle and bank CSV, run the deterministic
matching engine, persist the outcome, and return the buyer's recomputed
score. GET/POST endpoints below support Page 03's review screen."""

from __future__ import annotations

import csv
import io
import json
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app import ai_cache, repo
from app.config import get_config
from app.core.parsers import parse_bank_csv_rows, parse_gstr1_bundle
from app.core.reconcile import AMOUNT_EPSILON, run_reconciliation
from app.core.scoring import compute_score
from app.db.models import CreditNoteRow, InvoiceRow, UnmatchedQueueRow
from app.db.session import get_db
from app.schemas.api import MatchedRow, ReconcileRunResponse, UnmatchedQueueItem
from app.schemas.config import AppConfig
from app.schemas.domain import BuyerScore
from app.security import reconcile_rate_limiter

router = APIRouter(prefix="/api/reconcile", tags=["reconcile"])

REPO_ROOT = Path(__file__).resolve().parents[3]
SEED_DIR = REPO_ROOT / "data" / "seed"
LIVE_BATCH = "live_upload"


class ReconcileRunRequest(BaseModel):
    use_hero_sample: bool = True
    filings: list[dict] | None = Field(default=None, description="GSTR-1 bundle: one object per supplier filing")
    csv_text: str | None = Field(default=None, description="Raw bank statement CSV text")


def _load_inputs(payload: ReconcileRunRequest) -> tuple[list[dict], str]:
    if payload.use_hero_sample:
        filings = json.loads((SEED_DIR / "gstr1_hero.json").read_text(encoding="utf-8"))
        csv_text = (SEED_DIR / "bank_hero.csv").read_text(encoding="utf-8")
        return filings, csv_text
    if not payload.filings or not payload.csv_text:
        raise HTTPException(
            status_code=400,
            detail={"code": "MISSING_UPLOAD", "message": "Upload both a GSTR-1 file and a bank CSV, or use the hero sample.", "details": []},
        )
    return payload.filings, payload.csv_text


@router.post("/run", response_model=ReconcileRunResponse)
def run(payload: ReconcileRunRequest, request: Request, session: Session = Depends(get_db)) -> ReconcileRunResponse:
    client_key = request.client.host if request.client else "unknown"
    if not reconcile_rate_limiter.allow(client_key):
        raise HTTPException(
            status_code=429,
            detail={"code": "RATE_LIMITED", "message": "Too many reconciliation runs. Wait a moment and try again.", "details": []},
        )

    filings, csv_text = _load_inputs(payload)
    config = get_config()

    parsed_gstr1 = parse_gstr1_bundle(filings)
    bank_rows = list(csv.DictReader(io.StringIO(csv_text)))
    parsed_bank = parse_bank_csv_rows(bank_rows)

    supplier_names = repo.supplier_names_by_gstin(session)
    result = run_reconciliation(parsed_gstr1.invoices, parsed_gstr1.credit_notes, parsed_bank.transactions, supplier_names)

    buyer_gstin = parsed_gstr1.invoices[0].buyer_gstin if parsed_gstr1.invoices else None
    txn_by_id = {t.txn_id: t for t in parsed_bank.transactions}

    for cn in parsed_gstr1.credit_notes:
        if session.get(CreditNoteRow, cn.credit_note_no) is None:
            session.add(
                CreditNoteRow(
                    credit_note_no=cn.credit_note_no,
                    against_invoice_no=cn.against_invoice_no,
                    buyer_gstin=cn.buyer_gstin,
                    supplier_gstin=cn.supplier_gstin,
                    note_date=cn.note_date,
                    value=cn.value,
                )
            )

    for inv in parsed_gstr1.invoices:
        row = session.get(InvoiceRow, inv.invoice_no)
        if row is None:
            row = InvoiceRow(
                invoice_no=inv.invoice_no,
                buyer_gstin=inv.buyer_gstin,
                supplier_gstin=inv.supplier_gstin,
                invoice_date=inv.invoice_date,
                acceptance_date=inv.acceptance_date,
                value=inv.value,
                status="UNPAID",
                source_batch=LIVE_BATCH,
            )
            session.add(row)

    matched_invoice_nos: set[str] = set()
    for match in result.matches:
        row = session.get(InvoiceRow, match.invoice_no)
        if row is None:
            continue
        matched_invoice_nos.add(match.invoice_no)
        net_value = row.value
        fully_settled = match.allocated_amount >= net_value - AMOUNT_EPSILON
        if fully_settled:
            txn = txn_by_id.get(match.txn_id)
            row.status = "PAID"
            row.paid_date = txn.value_date if txn else None
            row.tds_pct_applied = match.tds_pct_applied
            row.confidence = match.confidence
            row.method = match.method.value
            row.source_batch = LIVE_BATCH
            row.matched_txn_id = match.txn_id

    session.execute(UnmatchedQueueRow.__table__.delete())
    for item in result.unmatched:
        txn = txn_by_id[item.txn_id]
        cached_no, cached_text = ai_cache.cached_suggestion(item.txn_id)
        session.add(
            UnmatchedQueueRow(
                txn_id=item.txn_id,
                value_date=txn.value_date,
                credit=txn.credit,
                ai_suggested_invoice_no=cached_no or item.ai_suggested_invoice_no,
                ai_suggestion_text=cached_text or item.ai_suggestion_text,
                status="PENDING",
            )
        )

    repo.set_demo_stage(session, "established")
    session.commit()

    score = _recompute_score(session, buyer_gstin, config) if buyer_gstin else None
    match_rate = len(matched_invoice_nos) / len(parsed_gstr1.invoices) if parsed_gstr1.invoices else 0.0

    return ReconcileRunResponse(
        match_count=len(result.matches),
        matched_invoice_count=len(matched_invoice_nos),
        unmatched_count=len(result.unmatched),
        match_rate=round(match_rate, 4),
        buyer_score=score,
        demo_stage="established",
    )


def _recompute_score(session: Session, buyer_gstin: str, config: AppConfig) -> BuyerScore:
    buyer = repo.get_buyer(session, buyer_gstin)
    paid, open_ = repo.scoring_trails(session, buyer_gstin, config.demo_as_of_date, include_all_suppliers=True)
    return compute_score(
        buyer_gstin=buyer_gstin,
        buyer_name=buyer.name if buyer else "Apex Auto OEM Ltd (Demo)",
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


@router.get("/matches", response_model=list[MatchedRow])
def matches(session: Session = Depends(get_db)) -> list[MatchedRow]:
    supplier_names = repo.supplier_names_by_gstin(session)
    rows = session.query(InvoiceRow).filter(InvoiceRow.source_batch == LIVE_BATCH, InvoiceRow.status == "PAID").all()
    return [
        MatchedRow(
            txn_id=r.matched_txn_id or "-",
            invoice_no=r.invoice_no,
            supplier_name=supplier_names.get(r.supplier_gstin, "Unknown supplier"),
            allocated_amount=r.value,
            confidence=r.confidence,
            method=r.method,
            tds_pct_applied=r.tds_pct_applied,
        )
        for r in rows
    ]


@router.get("/unmatched", response_model=list[UnmatchedQueueItem])
def unmatched(session: Session = Depends(get_db)) -> list[UnmatchedQueueItem]:
    rows = repo.unmatched_queue(session)
    return [
        UnmatchedQueueItem(
            txn_id=r.txn_id,
            ai_suggested_invoice_no=r.ai_suggested_invoice_no,
            ai_suggestion_text=r.ai_suggestion_text,
            status=r.status,
        )
        for r in rows
    ]


@router.post("/unmatched/{txn_id}/confirm", response_model=UnmatchedQueueItem)
def confirm(txn_id: str, session: Session = Depends(get_db)) -> UnmatchedQueueItem:
    row = session.get(UnmatchedQueueRow, txn_id)
    if row is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "No such unmatched row.", "details": []})
    if row.ai_suggested_invoice_no:
        invoice = session.get(InvoiceRow, row.ai_suggested_invoice_no)
        if invoice is not None:
            invoice.status = "PAID"
            invoice.paid_date = row.value_date
            invoice.confidence = 0.5
            invoice.method = "FUZZY"
            invoice.source_batch = LIVE_BATCH
            invoice.matched_txn_id = row.txn_id
    row.status = "CONFIRMED"
    session.commit()
    session.refresh(row)
    return _to_queue_item(row)


@router.post("/unmatched/{txn_id}/reject", response_model=UnmatchedQueueItem)
def reject(txn_id: str, session: Session = Depends(get_db)) -> UnmatchedQueueItem:
    row = session.get(UnmatchedQueueRow, txn_id)
    if row is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "No such unmatched row.", "details": []})
    row.status = "REJECTED"
    session.commit()
    return _to_queue_item(row)


def _to_queue_item(row: UnmatchedQueueRow) -> UnmatchedQueueItem:
    return UnmatchedQueueItem(
        txn_id=row.txn_id,
        ai_suggested_invoice_no=row.ai_suggested_invoice_no,
        ai_suggestion_text=row.ai_suggestion_text,
        status=row.status,
    )
