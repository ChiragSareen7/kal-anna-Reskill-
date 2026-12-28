"""API-level tests for the Contract Parser upload endpoint: rejects a file
over 5 MB, a binary file renamed to .txt, and a scanned (text-less) PDF
with the required readable message. Uses an isolated in-memory SQLite
session - never the real demo.db."""

from __future__ import annotations

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app import main
from app.api.contracts import SCANNED_PDF_MESSAGE
from app.db.models import Base
from app.db.session import get_db

FIXTURE_TEXT = (
    'SUPPLY AGREEMENT\n\n1. PARTIES\nThis Agreement is made between Apex Auto OEM Ltd ("Buyer") '
    'and Test Supplier Co ("Supplier").\n\n2. PAYMENT TERMS\nBuyer shall pay Supplier within 45 days '
    "from the date of acceptance.\n"
)


def _minimal_pdf(text_operators: bytes) -> bytes:
    """Builds a tiny, syntactically valid single-page PDF whose content
    stream is exactly `text_operators` - empty bytes produces a "scanned"
    PDF with no extractable text layer; a Tj text-showing operator
    produces a normal text-based PDF. Self-contained so these tests don't
    depend on any binary fixture file."""
    header = b"%PDF-1.4\n"
    obj1 = b"1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n"
    obj2 = b"2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n"
    obj3 = (
        b"3 0 obj\n<< /Type /Page /Parent 2 0 R /Resources << /Font << /F1 4 0 R >> >> "
        b"/MediaBox [0 0 200 200] /Contents 5 0 R >>\nendobj\n"
    )
    obj4 = b"4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n"
    obj5 = b"5 0 obj\n<< /Length " + str(len(text_operators)).encode() + b" >>\nstream\n" + text_operators + b"\nendstream\nendobj\n"

    body = header + obj1 + obj2 + obj3 + obj4 + obj5
    xref_offset = len(body)
    xref = b"xref\n0 6\n0000000000 65535 f \n" + b"0000000000 00000 n \n" * 5
    trailer = b"trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + str(xref_offset).encode() + b"\n%%EOF"
    return body + xref + trailer


TEXT_PDF_BYTES = _minimal_pdf(b"BT /F1 12 Tf 10 100 Td (Hello World) Tj ET")
SCANNED_PDF_BYTES = _minimal_pdf(b"")


@pytest.fixture
def client() -> TestClient:
    engine = create_engine("sqlite:///:memory:", connect_args={"check_same_thread": False}, poolclass=StaticPool)
    Base.metadata.create_all(engine)
    session = sessionmaker(bind=engine, expire_on_commit=False)()

    def _override_get_db():
        yield session

    main.app.dependency_overrides[get_db] = _override_get_db
    yield TestClient(main.app)
    main.app.dependency_overrides.pop(get_db, None)
    session.close()


def _upload(client: TestClient, filename: str, content: bytes):
    return client.post(
        "/api/contracts",
        params={"owner_gstin": "09TESTGSTIN001ZZ"},
        files={"file": (filename, content, "application/octet-stream")},
    )


def test_valid_text_contract_is_accepted(client: TestClient) -> None:
    response = _upload(client, "contract.txt", FIXTURE_TEXT.encode("utf-8"))
    assert response.status_code == 200
    body = response.json()
    assert body["extraction"]["buyer_party"]["value"] == "Apex Auto OEM Ltd"
    assert body["corrections"] == []


def test_valid_markdown_contract_is_accepted(client: TestClient) -> None:
    response = _upload(client, "contract.md", FIXTURE_TEXT.encode("utf-8"))
    assert response.status_code == 200


def test_text_based_pdf_is_accepted_and_text_extracted(client: TestClient) -> None:
    response = _upload(client, "contract.pdf", TEXT_PDF_BYTES)
    assert response.status_code == 200
    assert response.json()["extraction"]["buyer_party"]["confidence"] == "MISSING"  # "Hello World" has no parties


def test_file_over_5mb_is_rejected(client: TestClient) -> None:
    oversized = FIXTURE_TEXT.encode("utf-8") + b"x" * (5 * 1024 * 1024 + 1)
    response = _upload(client, "big.txt", oversized)
    assert response.status_code == 413
    assert response.json()["error"]["code"] == "FILE_TOO_LARGE"


def test_binary_file_renamed_to_txt_is_rejected(client: TestClient) -> None:
    binary_content = bytes(range(256)) * 4  # not valid UTF-8
    response = _upload(client, "disguised.txt", binary_content)
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "NOT_TEXT"


def test_scanned_pdf_with_no_text_layer_gives_the_readable_message(client: TestClient) -> None:
    response = _upload(client, "scanned.pdf", SCANNED_PDF_BYTES)
    assert response.status_code == 422
    body = response.json()
    assert body["error"]["code"] == "SCANNED_DOCUMENT"
    assert body["error"]["message"] == SCANNED_PDF_MESSAGE


def test_unsupported_extension_is_rejected(client: TestClient) -> None:
    response = _upload(client, "contract.docx", b"anything")
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "UNSUPPORTED_FILE_TYPE"


def test_list_and_detail_and_corrections_never_overwrite_the_parser_value(client: TestClient) -> None:
    upload = _upload(client, "contract.txt", FIXTURE_TEXT.encode("utf-8"))
    contract_id = upload.json()["id"]

    listing = client.get("/api/contracts", params={"gstin": "09TESTGSTIN001ZZ"})
    assert listing.status_code == 200
    item = listing.json()[0]
    assert item["id"] == contract_id
    # FIXTURE_TEXT states no contract date and no term, so both are null;
    # it has no signature block, which is a HIGH-severity flag, so the
    # list row's highest_severity must reflect that - not default to CLEAR.
    assert item["contract_date"] is None
    assert item["term"] is None
    assert item["highest_severity"] == "HIGH"

    correction = client.post(
        f"/api/contracts/{contract_id}/corrections",
        json={"field_name": "supplier_party", "corrected_value": "Corrected Supplier Name Ltd", "note": "Typo in the header"},
    )
    assert correction.status_code == 200
    body = correction.json()
    assert body["extraction"]["supplier_party"]["value"] == "Test Supplier Co"  # parser value untouched
    assert body["corrections"][0]["corrected_value"] == "Corrected Supplier Name Ltd"
    assert body["corrections"][0]["note"] == "Typo in the header"


def test_unknown_contract_is_404(client: TestClient) -> None:
    assert client.get("/api/contracts/does-not-exist").status_code == 404
    response = client.post(
        "/api/contracts/does-not-exist/corrections",
        json={"field_name": "scope", "corrected_value": "x"},
    )
    assert response.status_code == 404
