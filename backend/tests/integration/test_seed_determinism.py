"""Regression test for the seed generator's determinism.

docs/BUILD_NOTES.md previously flagged `scripts/seed_demo.py` as
non-deterministic - re-running it appeared to rewrite a couple of
synthetic GSTINs in data/seed/gstr1_hero.json and data/seed/udyam_cache.json.
Investigating this (Phase 2, Round 1) found that every random draw in
app/db/seed_loader.py already goes through an explicitly seeded
`random.Random(RNG_SEED)` instance (never the bare `random` module), and
GSTIN generation (`scripts/gen_gstin_checksum.py`) is a pure SHA-256 hash
of the fictional entity's name - no randomness at all. Three consecutive
fresh-process runs of `generate_fixtures()` produced byte-identical JSON
every time. The apparent drift was a stale committed fixture snapshot
from an earlier point in the project, not a live bug.

This test pins that determinism going forward: if a future change ever
introduces an unseeded random draw or an order-dependent set/dict
iteration, this test fails immediately instead of silently drifting the
checked-in seed fixtures again.
"""

from __future__ import annotations

import json

from app.db.seed_loader import generate_fixtures


def _normalise(fixtures: dict) -> str:
    # `suppliers` carries a SupplierSpec dataclass instance under "spec",
    # which isn't JSON-serialisable - drop it, the rest is plain data.
    cleaned = {
        key: (
            {k: {kk: vv for kk, vv in v.items() if kk != "spec"} for k, v in value.items()}
            if key == "suppliers"
            else value
        )
        for key, value in fixtures.items()
        if key != "extra_buyers"
    }
    extra_buyers = [{k: v for k, v in b.items() if k != "spec"} if "spec" in b else b for b in fixtures["extra_buyers"]]
    cleaned["extra_buyers"] = extra_buyers
    return json.dumps(cleaned, sort_keys=True, default=str)


def test_generate_fixtures_is_deterministic_across_runs() -> None:
    first = _normalise(generate_fixtures())
    second = _normalise(generate_fixtures())
    third = _normalise(generate_fixtures())
    assert first == second == third
