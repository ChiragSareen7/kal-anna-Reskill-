"""Loads and caches config/config.json as a validated AppConfig. The only I/O
boundary for app-wide settings; everything in app.core takes AppConfig as a
plain argument instead of reading files itself."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

from app.schemas.config import AppConfig

REPO_ROOT = Path(__file__).resolve().parents[2]
CONFIG_PATH = REPO_ROOT / "config" / "config.json"
CONTRACT_RULES_PATH = REPO_ROOT / "config" / "contract_rules.json"


@lru_cache(maxsize=1)
def get_config() -> AppConfig:
    raw = json.loads(CONFIG_PATH.read_text(encoding="utf-8"))
    return AppConfig.model_validate(raw)


@lru_cache(maxsize=1)
def get_contract_rules() -> dict:
    """The Contract Parser's regex/keyword/flag-wording rules (Phase 2,
    Round 2). Loaded as a plain dict, not a pydantic model - every
    extractor takes it as a plain argument, same spirit as AppConfig."""
    return json.loads(CONTRACT_RULES_PATH.read_text(encoding="utf-8"))
