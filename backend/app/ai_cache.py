"""Loads the cached AI suggestion text for unmatched bank rows (plan rule
5: the AI touch is cached, never called live during the demo)."""

from __future__ import annotations

import json
from functools import lru_cache
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[2]
CACHE_PATH = REPO_ROOT / "data" / "cache" / "ai_suggestions.json"


@lru_cache(maxsize=1)
def _load() -> dict[str, dict[str, str]]:
    if not CACHE_PATH.exists():
        return {}
    raw = json.loads(CACHE_PATH.read_text(encoding="utf-8"))
    return {k: v for k, v in raw.items() if not k.startswith("_")}


def cached_suggestion(txn_id: str) -> tuple[str | None, str | None]:
    entry = _load().get(txn_id)
    if not entry:
        return None, None
    return entry.get("ai_suggested_invoice_no"), entry.get("ai_suggestion_text")
