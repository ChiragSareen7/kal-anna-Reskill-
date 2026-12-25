"""Restores demo.db to its pristine seed state without going through the
API (used by `make reset` as a fallback when the backend isn't running).
Identical effect to POST /api/demo/reset - both call the same seed_loader.

Run: python scripts/reset_demo.py
"""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.db.seed_loader import generate_fixtures, load_into_db  # noqa: E402

if __name__ == "__main__":
    fixtures = generate_fixtures()
    load_into_db(fixtures)
    print("demo.db reset to its starting state.")
