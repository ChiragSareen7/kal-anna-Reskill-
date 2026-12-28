"""Shared Dispute Timeline (Phase 2, Round 2): both parties append events to
one shared, ordered timeline. Event text is returned as plain, unescaped
text - escaping happens at the rendering boundary (the React frontend's
default text-child escaping), not here. Pre-escaping JSON data that a
React app will safely escape again on render double-encodes entities
(e.g. an apostrophe becomes the literal string "&#x27;" on screen) - a
real bug found and fixed during Round 3's visual QA. The frontend never
uses dangerouslySetInnerHTML for this text, which is what makes leaving
escaping to render-time safe."""

from __future__ import annotations

from datetime import date, datetime

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app import repo
from app.config import get_config
from app.core.disputes import (
    DisputeEvent,
    EventOrderError,
    EventTextTooLongError,
    days_open,
    days_since_last_event,
    dispute_status,
    validate_new_event,
)
from app.db.models import DisputeEventRow, DisputeRow
from app.db.session import get_db
from app.schemas.api import DisputeDetail, DisputeEventOut, DisputeSummary, NewDisputeEventRequest

router = APIRouter(prefix="/api/disputes", tags=["disputes"])


def _to_core_event(row: DisputeEventRow) -> DisputeEvent:
    return DisputeEvent(
        timestamp=row.timestamp,
        actor=row.actor,  # type: ignore[arg-type]
        type=row.type,  # type: ignore[arg-type]
        text=row.text,
        attachment_ref=row.attachment_ref,
    )


def _summary(session: Session, row: DisputeRow, as_of: date) -> DisputeSummary:
    events = [_to_core_event(e) for e in repo.events_for_dispute(session, row.id)]
    return DisputeSummary(
        id=row.id,
        supplier_gstin=row.supplier_gstin,
        buyer_gstin=row.buyer_gstin,
        subject=row.subject,
        status=dispute_status(events).value,
        days_open=days_open(events, as_of),
        days_since_last_event=days_since_last_event(events, as_of),
        event_count=len(events),
    )


@router.get("", response_model=list[DisputeSummary])
def list_disputes(gstin: str = Query(...), session: Session = Depends(get_db)) -> list[DisputeSummary]:
    as_of = get_config().demo_as_of_date
    rows = repo.disputes_for_gstin(session, gstin)
    return [_summary(session, r, as_of) for r in rows]


@router.get("/{dispute_id}", response_model=DisputeDetail)
def get_dispute(dispute_id: str, session: Session = Depends(get_db)) -> DisputeDetail:
    row = repo.get_dispute(session, dispute_id)
    if row is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown dispute.", "details": []})

    as_of = get_config().demo_as_of_date
    event_rows = repo.events_for_dispute(session, dispute_id)
    events = [_to_core_event(e) for e in event_rows]

    return DisputeDetail(
        id=row.id,
        supplier_gstin=row.supplier_gstin,
        buyer_gstin=row.buyer_gstin,
        subject=row.subject,
        status=dispute_status(events).value,
        days_open=days_open(events, as_of),
        days_since_last_event=days_since_last_event(events, as_of),
        events=[
            DisputeEventOut(
                timestamp=e.timestamp.isoformat(),
                actor=e.actor,
                type=e.type,
                text=e.text,
                attachment_ref=e.attachment_ref,
            )
            for e in event_rows
        ],
    )


@router.post("/{dispute_id}/events", response_model=DisputeDetail)
def add_event(dispute_id: str, payload: NewDisputeEventRequest, session: Session = Depends(get_db)) -> DisputeDetail:
    row = repo.get_dispute(session, dispute_id)
    if row is None:
        raise HTTPException(status_code=404, detail={"code": "NOT_FOUND", "message": "Unknown dispute.", "details": []})

    try:
        new_timestamp = datetime.fromisoformat(payload.timestamp)
    except ValueError:
        raise HTTPException(
            status_code=400,
            detail={"code": "BAD_TIMESTAMP", "message": "Timestamp must be in ISO 8601 format.", "details": []},
        ) from None

    existing = [_to_core_event(e) for e in repo.events_for_dispute(session, dispute_id)]
    try:
        validate_new_event(existing, new_timestamp, payload.text)
    except EventOrderError as exc:
        raise HTTPException(status_code=400, detail={"code": "EVENT_OUT_OF_ORDER", "message": str(exc), "details": []}) from exc
    except EventTextTooLongError as exc:
        raise HTTPException(status_code=400, detail={"code": "TEXT_TOO_LONG", "message": str(exc), "details": []}) from exc

    session.add(
        DisputeEventRow(
            dispute_id=dispute_id,
            timestamp=new_timestamp,
            actor=payload.actor,
            type=payload.type,
            text=payload.text,
            attachment_ref=payload.attachment_ref,
        )
    )
    session.commit()

    return get_dispute(dispute_id, session)
