"""CLI entry point: builds demo.db from scratch. The actual generator lives
in backend/app/db/seed_loader.py so the API's /api/demo/reset can call it
directly, without a scripts/ -> backend import running the other way.

Run: python scripts/seed_demo.py
"""

from __future__ import annotations

import sys
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO_ROOT / "backend"))

from app.db.seed_loader import main  # noqa: E402

if __name__ == "__main__":
    main()
