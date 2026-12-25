"""POST /api/demo/reset - restores demo.db to its pristine, deterministic
seed state. Used by the header's "Reset demo" button and the judge-breaks-
something runbook step."""

from __future__ import annotations

from fastapi import APIRouter

from app.db.seed_loader import generate_fixtures, load_into_db

router = APIRouter(prefix="/api/demo", tags=["demo"])


@router.post("/reset")
def reset() -> dict[str, str]:
    fixtures = generate_fixtures()
    load_into_db(fixtures)
    return {"status": "RESET_OK"}
