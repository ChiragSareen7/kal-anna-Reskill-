"""GET /api/config - exposes config/config.json, including the verified
flags, so the frontend can show "source: unverified" on the Method page."""

from __future__ import annotations

from fastapi import APIRouter

from app.config import get_config
from app.schemas.config import AppConfig

router = APIRouter(prefix="/api", tags=["config"])


@router.get("/config", response_model=AppConfig)
def read_config() -> AppConfig:
    return get_config()
