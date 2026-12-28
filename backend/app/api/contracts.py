"""Contract Parser API (Phase 2, Round 2): upload a .txt/.md/text-based
.pdf contract, get back a fully extracted, flagged, summarised card. The
parser itself (app.core.contracts) is pure; this module is the only place
that touches a file, a session, or a PDF library."""

from __future__ import annotations

import io
import json
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile
from pypdf import PdfReader
from pypdf.errors import PdfReadError
from sqlalchemy.orm import Session

from app import repo
from app.config import get_contract_rules
from app.core.contracts.parse import parse_contract
from app.db.models import ContractCorrectionRow, ContractRow
from app.db.session import get_db
from app.schemas.api import ContractCorrectionRequest, ContractListItem, ContractSummaryStats

router = APIRouter(prefix="/api/contracts", tags=["contracts"])

MAX_CONTRACT_BYTES = 5 * 1024 * 1024
ALLOWED_EXTENSIONS = {".txt", ".md", ".pdf"}
SCANNED_PDF_MESSAGE = "This looks like a scanned document. Upload a text version or type the key terms in."


def _extension_of(filename: str) -> str:
    return Path(filename or "").suffix.lower()


def _extract_text(filename: str, data: bytes) -> str:
    ext = _extension_of(filename)
    if ext == ".pdf":
        try:
            reader = PdfReader(io.BytesIO(data))
        except PdfReadError as exc:
            raise HTTPException(
                status_code=400,
                detail={"code": "UNREADABLE_PDF", "message": "Could not read this PDF file.", "details": []},
            ) from exc
        pages_text = [page.extract_text() or "" for page in reader.pages]
        text = "\n".join(pages_text).strip()
        if not text:
            raise HTTPException(
                status_code=422,
                detail={"code": "SCANNED_DOCUMENT", "message": SCANNED_PDF_MESSAGE, "details": []},
            )
        return text

    try:
        return data.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=400,
            detail={
                "code": "NOT_TEXT",
                "message": "This file doesn't look like readable text. Upload a .txt, .md or text-based .pdf.",
                "details": [],
            },
        ) from exc


def _summary_stats(extraction: dict[str, Any]) -> ContractSummaryStats:
    flags = extraction["flags"]
    return ContractSummaryStats(
        high=sum(1 for f in flags if f["severity"] == "HIGH"),
        medium=sum(1 for f in flags if f["severity"] == "MEDIUM"),
        info=sum(1 for f in flags if f["severity"] == "INFO"),
    )


def _highest_severity(stats: ContractSummaryStats) -> str:
    if stats.high > 0:
        return "HIGH"
    if stats.medium > 0:
        return "MEDIUM"
    if stats.info > 0:
        return "INFO"
    return "CLEAR"


@router.post("")
async def upload_contract(
    owner_gstin: str,
    file: UploadFile,
    session: Session = Depends(get_db),
) -> dict[str, Any]:
    filename = file.filename or "upload"
    ext = _extension_of(filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail={"code": "UNSUPPORTED_FILE_TYPE", "message": "Only .txt, .md and .pdf files are accepted.", "details": []},
        )

    data = await file.read()
    if len(data) > MAX_CONTRACT_BYTES:
        raise HTTPException(
            status_code=413, detail={"code": "FILE_TOO_LARGE", "message": "File is larger than 5 MB.", "details": []}
        )

    text = _extract_text(filename, data)
    rules = get_contract_rules()
    extraction = parse_contract(text, rules)
    extraction_dict = extraction.to_dict()

    contract_id = uuid.uuid4().hex
    row = ContractRow(
        id=contract_id,
        owner_gstin=owner_gstin,
        filename=filename,
        uploaded_at=datetime.now(UTC).replace(tzinfo=None),
        raw_text=text,
        extraction_json=_dumps(extraction_dict),
    )
    session.add(row)
    session.commit()

    return {"id": contract_id, "filename": filename, "extraction": extraction_dict, "corrections": []}


@router.get("")
def list_contracts(gstin: str = Query(...), session: Session = Depends(get_db)) -> list[ContractListItem]:
    rows = repo.contracts_for_gstin(session, gstin)
    items = []
    for row in rows:
        extraction = _loads(row.extraction_json)
        stats = _summary_stats(extraction)
        items.append(
            ContractListItem(
                id=row.id,
                filename=row.filename,
                uploaded_at=row.uploaded_at.isoformat(),
                buyer=extraction["buyer_party"]["value"],
                supplier=extraction["supplier_party"]["value"],
                contract_date=extraction["contract_date"]["value"],
                term=extraction["term"]["value"],
                stats=stats,
                highest_severity=_highest_severity(stats),
            )
        )
    return items


@router.get("/{contract_id}")
def get_contract(contract_id: str, session: Session = Depends(get_db)) -> dict[str, Any]:
    row = repo.get_contract(session, contract_id)
    if row is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown contract.", "details": []})

    corrections = repo.corrections_for_contract(session, contract_id)
    return {
        "id": row.id,
        "filename": row.filename,
        "uploaded_at": row.uploaded_at.isoformat(),
        "owner_gstin": row.owner_gstin,
        "extraction": _loads(row.extraction_json),
        "corrections": [
            {
                "field_name": c.field_name,
                "corrected_value": _loads(c.corrected_value),
                "note": c.note,
                "created_at": c.created_at.isoformat(),
            }
            for c in corrections
        ],
    }


@router.post("/{contract_id}/corrections")
def add_correction(contract_id: str, payload: ContractCorrectionRequest, session: Session = Depends(get_db)) -> dict[str, Any]:
    row = repo.get_contract(session, contract_id)
    if row is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown contract.", "details": []})

    session.add(
        ContractCorrectionRow(
            contract_id=contract_id,
            field_name=payload.field_name,
            corrected_value=_dumps(payload.corrected_value),
            note=payload.note,
            created_at=datetime.now(UTC).replace(tzinfo=None),
        )
    )
    session.commit()
    return get_contract(contract_id, session)


def _dumps(value: Any) -> str:
    return json.dumps(value)


def _loads(value: str) -> Any:
    return json.loads(value)
