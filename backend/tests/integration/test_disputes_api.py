"""API-level tests for the Shared Dispute Timeline: ordering, escaping and
timestamp-order rejection. Uses an isolated in-memory SQLite session, never
the real demo.db - same pattern as test_compliance_api.py."""

from __future__ import annotations

from datetime import datetime

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main
from app.db.models import Base, DisputeEventRow, DisputeRow
from app.db.session import get_db


@pytest.fixture
def client() -> TestClient:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, expire_on_commit=False)()

    session.add(DisputeRow(id="d1", supplier_gstin="09SUPPLIER0001ZZ", buyer_gstin="09BUYER00001ZZ", subject="Test dispute"))
    session.add(
        DisputeEventRow(
            dispute_id="d1",
            timestamp=datetime.fromisoformat("2026-12-01T10:00:00"),
            actor="SUPPLIER",
            type="RAISED",
            text="Initial complaint",
            attachment_ref=None,
        )
    )
    session.add(
        DisputeEventRow(
            dispute_id="d1",
            timestamp=datetime.fromisoformat("2026-12-05T10:00:00"),
            actor="BUYER",
            type="RESPONSE",
            text="Looking into it",
            attachment_ref=None,
        )
    )
    session.commit()

    def _override_get_db():
        yield session

    main.app.dependency_overrides[get_db] = _override_get_db
    yield TestClient(main.app)
    main.app.dependency_overrides.pop(get_db, None)
    session.close()


def test_list_by_gstin_finds_disputes_on_either_side(client: TestClient) -> None:
    as_supplier = client.get("/api/disputes", params={"gstin": "09SUPPLIER0001ZZ"})
    as_buyer = client.get("/api/disputes", params={"gstin": "09BUYER00001ZZ"})
    assert as_supplier.status_code == 200
    assert as_buyer.status_code == 200
    assert [d["id"] for d in as_supplier.json()] == ["d1"]
    assert [d["id"] for d in as_buyer.json()] == ["d1"]


def test_list_by_unrelated_gstin_is_empty(client: TestClient) -> None:
    response = client.get("/api/disputes", params={"gstin": "09NOBODY0001ZZZ"})
    assert response.status_code == 200
    assert response.json() == []


def test_detail_returns_events_in_chronological_order(client: TestClient) -> None:
    response = client.get("/api/disputes/d1")
    assert response.status_code == 200
    body = response.json()
    timestamps = [e["timestamp"] for e in body["events"]]
    assert timestamps == sorted(timestamps)
    assert body["status"] == "OPEN"


def test_event_text_is_returned_raw_not_pre_escaped(client: TestClient) -> None:
    """The API returns plain text; escaping happens at render time in the
    React frontend (its default text-child escaping), never here. Earlier
    this endpoint pre-escaped with html.escape() - which, once React
    escaped it a second time on render, turned an apostrophe into the
    literal on-screen string "&#x27;". Round 3 found and fixed that; this
    test pins the corrected (raw) behaviour so it can't regress."""
    add = client.post(
        "/api/disputes/d1/events",
        json={
            "timestamp": "2026-12-10T10:00:00",
            "actor": "SUPPLIER",
            "type": "EVIDENCE_ADDED",
            "text": "We don't see a credit note. <this is not html>",
        },
    )
    assert add.status_code == 200
    new_event = add.json()["events"][-1]
    assert new_event["text"] == "We don't see a credit note. <this is not html>"


def test_event_added_in_order_is_accepted_and_appears_last(client: TestClient) -> None:
    response = client.post(
        "/api/disputes/d1/events",
        json={"timestamp": "2026-12-10T09:00:00", "actor": "SUPPLIER", "type": "MEETING", "text": "Call scheduled"},
    )
    assert response.status_code == 200
    events = response.json()["events"]
    assert events[-1]["text"] == "Call scheduled"
    assert events[-1]["timestamp"] == "2026-12-10T09:00:00"


def test_event_before_the_last_event_is_rejected_with_a_readable_message(client: TestClient) -> None:
    response = client.post(
        "/api/disputes/d1/events",
        json={"timestamp": "2026-12-02T00:00:00", "actor": "BUYER", "type": "RESPONSE", "text": "Too early"},
    )
    assert response.status_code == 400
    body = response.json()
    assert body["error"]["code"] == "EVENT_OUT_OF_ORDER"
    assert "chronological order" in body["error"]["message"]


def test_event_text_over_500_characters_is_rejected(client: TestClient) -> None:
    response = client.post(
        "/api/disputes/d1/events",
        json={"timestamp": "2026-12-10T10:00:00", "actor": "SUPPLIER", "type": "MEETING", "text": "x" * 501},
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "TEXT_TOO_LONG"


def test_unknown_dispute_is_404(client: TestClient) -> None:
    assert client.get("/api/disputes/does-not-exist").status_code == 404
    response = client.post(
        "/api/disputes/does-not-exist/events",
        json={"timestamp": "2026-12-10T10:00:00", "actor": "SUPPLIER", "type": "MEETING", "text": "x"},
    )
    assert response.status_code == 404
