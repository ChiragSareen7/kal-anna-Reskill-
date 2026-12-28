"""Compliance Calendar and Document Vault (Phase 2, Round 1). The only
upload endpoint in this app that writes a file to disk - every other
upload (GSTR-1, bank CSV) is parsed in memory and discarded. Files are
MIME-sniffed by their actual bytes, capped at 2 MB, and stored under a
server-generated UUID name - the client-supplied filename is never used to
build a path, so path traversal via filename is not possible by
construction."""

from __future__ import annotations

import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Request, UploadFile
from fastapi.responses import Response
from sqlalchemy.orm import Session

from app import repo
from app.config import get_config
from app.core.compliance import ComplianceItem, compliance_status, days_until_due, next_due_item
from app.db.models import ComplianceItemRow
from app.db.session import get_db
from app.schemas.api import ComplianceItemOut, ComplianceResponse
from app.security import COMPLIANCE_DOC_MAX_BYTES, sniff_mime, upload_rate_limiter

router = APIRouter(prefix="/api/compliance", tags=["compliance"])

REPO_ROOT = Path(__file__).resolve().parents[3]
UPLOADS_DIR = REPO_ROOT / "data" / "uploads"


def _check_rate_limit(request: Request) -> None:
    client_key = request.client.host if request.client else "unknown"
    if not upload_rate_limiter.allow(client_key):
        raise HTTPException(status_code=429, detail={"code": "RATE_LIMITED", "message": "Too many uploads. Wait a moment and try again.", "details": []})


def _owner_name(session: Session, gstin: str) -> str | None:
    buyer = repo.get_buyer(session, gstin)
    if buyer is not None:
        return buyer.name
    supplier = repo.supplier_by_gstin(session, gstin)
    if supplier is not None:
        return supplier.name
    return None


def _rows_for_owner(session: Session, gstin: str) -> list[ComplianceItemRow]:
    return list(
        session.query(ComplianceItemRow).filter(ComplianceItemRow.owner_gstin == gstin).order_by(ComplianceItemRow.due_date).all()
    )


def _to_core(row: ComplianceItemRow) -> ComplianceItem:
    return ComplianceItem(
        id=row.id,
        owner_gstin=row.owner_gstin,
        type=row.type,
        title=row.title,
        due_date=row.due_date,
        document_ref=row.document_ref,
        done=row.done,
    )


def _to_out(row: ComplianceItemRow, as_of, due_soon_days: int) -> ComplianceItemOut:
    status = compliance_status(row.due_date, as_of, due_soon_days, row.done)
    return ComplianceItemOut(
        id=row.id,
        owner_gstin=row.owner_gstin,
        type=row.type,
        title=row.title,
        due_date=row.due_date.isoformat(),
        document_ref=row.document_ref,
        done=row.done,
        status=status.value,
        days_until_due=days_until_due(row.due_date, as_of),
    )


def _get_item_or_404(session: Session, gstin: str, item_id: str) -> ComplianceItemRow:
    row = session.get(ComplianceItemRow, item_id)
    if row is None or row.owner_gstin != gstin:
        raise HTTPException(
            status_code=404,
            detail={"code": "NOT_FOUND", "message": "Unknown compliance item for this GSTIN.", "details": []},
        )
    return row


@router.get("/{gstin}", response_model=ComplianceResponse)
def compliance_for_owner(gstin: str, session: Session = Depends(get_db)) -> ComplianceResponse:
    owner_name = _owner_name(session, gstin)
    if owner_name is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown GSTIN.", "details": []})

    config = get_config()
    as_of = config.demo_as_of_date
    rows = _rows_for_owner(session, gstin)
    core_items = [_to_core(r) for r in rows]
    next_item = next_due_item(core_items, as_of)

    return ComplianceResponse(
        owner_gstin=gstin,
        owner_name=owner_name,
        as_of=as_of.isoformat(),
        due_soon_days=config.compliance.due_soon_days,
        items=[_to_out(r, as_of, config.compliance.due_soon_days) for r in rows],
        next_due_item_id=next_item.id if next_item else None,
    )


@router.post("/{gstin}/items/{item_id}/mark-done", response_model=ComplianceItemOut)
def mark_done(gstin: str, item_id: str, session: Session = Depends(get_db)) -> ComplianceItemOut:
    config = get_config()
    row = _get_item_or_404(session, gstin, item_id)
    row.done = True
    session.commit()
    session.refresh(row)
    return _to_out(row, config.demo_as_of_date, config.compliance.due_soon_days)


@router.post("/{gstin}/items/{item_id}/document", response_model=ComplianceItemOut)
async def upload_document(
    gstin: str,
    item_id: str,
    request: Request,
    file: UploadFile,
    session: Session = Depends(get_db),
) -> ComplianceItemOut:
    _check_rate_limit(request)
    config = get_config()
    row = _get_item_or_404(session, gstin, item_id)

    data = await file.read()
    if len(data) > COMPLIANCE_DOC_MAX_BYTES:
        raise HTTPException(
            status_code=413,
            detail={"code": "FILE_TOO_LARGE", "message": "File is larger than 2 MB.", "details": []},
        )

    sniffed = sniff_mime(data)
    if sniffed is None:
        raise HTTPException(
            status_code=415,
            detail={"code": "UNSUPPORTED_MEDIA_TYPE", "message": "Only PDF, PNG or JPG files are accepted.", "details": []},
        )
    _, extension = sniffed

    UPLOADS_DIR.mkdir(parents=True, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}{extension}"
    (UPLOADS_DIR / stored_name).write_bytes(data)

    row.document_ref = stored_name
    row.done = True
    session.commit()
    session.refresh(row)
    return _to_out(row, config.demo_as_of_date, config.compliance.due_soon_days)


def _ics_escape(text: str) -> str:
    return text.replace("\\", "\\\\").replace(",", "\\,").replace(";", "\\;").replace("\n", "\\n")


@router.get("/{gstin}/calendar.ics")
def calendar_ics(gstin: str, session: Session = Depends(get_db)) -> Response:
    owner_name = _owner_name(session, gstin)
    if owner_name is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown GSTIN.", "details": []})

    config = get_config()
    stamp = config.demo_as_of_date.strftime("%Y%m%dT000000Z")
    rows = _rows_for_owner(session, gstin)

    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Kal Aana//Compliance Calendar//EN", "CALSCALE:GREGORIAN"]
    for row in rows:
        lines += [
            "BEGIN:VEVENT",
            f"UID:{row.id}@kalaana.demo",
            f"DTSTAMP:{stamp}",
            f"DTSTART;VALUE=DATE:{row.due_date.strftime('%Y%m%d')}",
            f"SUMMARY:{_ics_escape(row.title)}",
            f"DESCRIPTION:{_ics_escape(f'{row.type} - fictional demo data, not a real compliance deadline.')}",
            "END:VEVENT",
        ]
    lines.append("END:VCALENDAR")
    body = "\r\n".join(lines) + "\r\n"

    return Response(
        content=body,
        media_type="text/calendar",
        headers={"Content-Disposition": f'attachment; filename="compliance_{gstin}.ics"'},
    )
