"""POST /api/uploads/gstr1 and /api/uploads/bank - stateless validation
feedback for Page 02's drop zones (row counts, detected mode, readable
errors). Running the actual match happens in /api/reconcile/run."""

from __future__ import annotations

import csv
import io
import json
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, Field

from app.core.parsers import parse_bank_csv_rows, parse_gstr1_bundle
from app.schemas.api import UploadResult
from app.security import (
    BANK_CSV_MAX_BYTES,
    GSTR1_MAX_BYTES,
    upload_rate_limiter,
)

router = APIRouter(prefix="/api/uploads", tags=["uploads"])
REPO_ROOT = Path(__file__).resolve().parents[3]
SEED_DIR = REPO_ROOT / "data" / "seed"


def _check_rate_limit(request: Request) -> None:
    client_key = request.client.host if request.client else "unknown"
    if not upload_rate_limiter.allow(client_key):
        raise HTTPException(status_code=429, detail={"code": "RATE_LIMITED", "message": "Too many uploads. Wait a moment and try again.", "details": []})


class Gstr1UploadRequest(BaseModel):
    use_hero_sample: bool = False
    filings: list[dict] | None = Field(default=None)


class BankUploadRequest(BaseModel):
    use_hero_sample: bool = False
    csv_text: str | None = Field(default=None)


@router.post("/gstr1", response_model=UploadResult)
def upload_gstr1(payload: Gstr1UploadRequest, request: Request) -> UploadResult:
    _check_rate_limit(request)
    if payload.use_hero_sample:
        filings = json.loads((SEED_DIR / "gstr1_hero.json").read_text(encoding="utf-8"))
    else:
        if payload.filings is None:
            raise HTTPException(status_code=400, detail={"code": "MISSING_FILE", "message": "No GSTR-1 file provided.", "details": []})
        filings = payload.filings
        size = len(json.dumps(filings).encode("utf-8"))
        if size > GSTR1_MAX_BYTES:
            raise HTTPException(status_code=413, detail={"code": "FILE_TOO_LARGE", "message": "GSTR-1 file is larger than 5 MB.", "details": []})

    parsed = parse_gstr1_bundle(filings)
    modes = {"b2b": sum(len(f.get("b2b", [])) for f in filings), "cdnr": sum(len(f.get("cdnr", [])) for f in filings)}
    return UploadResult(
        accepted_row_count=len(parsed.invoices) + len(parsed.credit_notes),
        dropped_row_count=len(parsed.errors),
        errors=parsed.errors,
        label=f"{len(parsed.invoices)} invoices and {len(parsed.credit_notes)} credit notes detected across {modes['b2b']} filing(s)",
    )


@router.post("/bank", response_model=UploadResult)
def upload_bank(payload: BankUploadRequest, request: Request) -> UploadResult:
    _check_rate_limit(request)
    if payload.use_hero_sample:
        csv_text = (SEED_DIR / "bank_hero.csv").read_text(encoding="utf-8")
    else:
        if payload.csv_text is None:
            raise HTTPException(status_code=400, detail={"code": "MISSING_FILE", "message": "No bank CSV file provided.", "details": []})
        csv_text = payload.csv_text
        if len(csv_text.encode("utf-8")) > BANK_CSV_MAX_BYTES:
            raise HTTPException(status_code=413, detail={"code": "FILE_TOO_LARGE", "message": "Bank CSV is larger than 2 MB.", "details": []})

    rows = list(csv.DictReader(io.StringIO(csv_text)))
    parsed = parse_bank_csv_rows(rows)
    modes = {t.mode.value for t in parsed.transactions}
    return UploadResult(
        accepted_row_count=len(parsed.transactions),
        dropped_row_count=len(parsed.errors),
        errors=parsed.errors,
        label=f"{len(parsed.transactions)} rows detected: {', '.join(sorted(modes)) or 'no recognised transfer mode'}",
    )
