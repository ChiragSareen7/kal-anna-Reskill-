"""API-level tests for the Document Vault's upload validation. Uses an
isolated in-memory SQLite session (never the real demo.db) and a temp
uploads directory, so this never touches or pollutes live demo state."""

from __future__ import annotations

from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main
from app.api import compliance as compliance_api
from app.db.models import Base, ComplianceItemRow
from app.db.session import get_db

VALID_PDF_BYTES = b"%PDF-1.4\n%fake pdf content for testing, nothing real\n"
FAKE_EXE_BYTES = b"MZ\x90\x00\x03\x00\x00\x00" + b"not actually a pdf" * 10
OVERSIZED_PDF_BYTES = b"%PDF-1.4\n" + b"0" * (3 * 1024 * 1024)


@pytest.fixture
def client(tmp_path, monkeypatch) -> TestClient:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    test_session_factory = sessionmaker(bind=engine, expire_on_commit=False)
    session = test_session_factory()

    session.add(
        ComplianceItemRow(
            id="test_item_1",
            owner_gstin="09TESTGSTIN001ZZ",
            type="UDYAM",
            title="Test compliance item",
            due_date=date(2027, 1, 1),
            document_ref=None,
            done=False,
        )
    )
    session.commit()

    def _override_get_db():
        yield session

    monkeypatch.setattr(compliance_api, "UPLOADS_DIR", tmp_path / "uploads")
    main.app.dependency_overrides[get_db] = _override_get_db
    yield TestClient(main.app)
    main.app.dependency_overrides.pop(get_db, None)
    session.close()


def _upload(client: TestClient, content: bytes, filename: str) -> object:
    return client.post(
        "/api/compliance/09TESTGSTIN001ZZ/items/test_item_1/document",
        files={"file": (filename, content, "application/octet-stream")},
    )


def test_valid_pdf_is_accepted(client: TestClient) -> None:
    response = _upload(client, VALID_PDF_BYTES, "my-certificate.pdf")
    assert response.status_code == 200
    body = response.json()
    assert body["done"] is True
    assert body["document_ref"].endswith(".pdf")


def test_oversized_file_is_rejected(client: TestClient) -> None:
    response = _upload(client, OVERSIZED_PDF_BYTES, "big.pdf")
    assert response.status_code == 413


def test_exe_renamed_to_pdf_is_rejected_by_mime_sniffing(client: TestClient) -> None:
    response = _upload(client, FAKE_EXE_BYTES, "totally-a-pdf.pdf")
    assert response.status_code == 415


def test_path_traversal_filename_cannot_escape_the_uploads_directory(client: TestClient, tmp_path) -> None:
    response = _upload(client, VALID_PDF_BYTES, "../../../../etc/passwd.pdf")
    assert response.status_code == 200
    document_ref = response.json()["document_ref"]

    # The stored name must never be (or contain) the attacker's path -
    # it's always a fresh UUID this server generated.
    assert "/" not in document_ref
    assert ".." not in document_ref
    assert "passwd" not in document_ref

    uploads_dir = tmp_path / "uploads"
    stored_files = list(uploads_dir.iterdir())
    assert len(stored_files) == 1
    assert stored_files[0].name == document_ref
    # Nothing escaped the uploads directory.
    assert not (tmp_path / "etc").exists()


def test_unknown_item_is_404(client: TestClient) -> None:
    response = client.post(
        "/api/compliance/09TESTGSTIN001ZZ/items/does-not-exist/document",
        files={"file": ("a.pdf", VALID_PDF_BYTES, "application/octet-stream")},
    )
    assert response.status_code == 404
