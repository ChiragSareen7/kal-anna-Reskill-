# Kal Aana

Kal Aana is a payment-speed score for big buyers, built from their own suppliers' bank-verified invoice history. It pairs that score with a buyer-side tax-risk dashboard, because unpaid MSME invoices now cost the buyer tax money too.

**All data in this repository is fictional.** Every company, GSTIN, UTR and invoice is made up for this demo. See `docs/BUILD_NOTES.md` for what's still unverified.

## Run it in three commands

```bash
make setup   # installs backend + frontend + e2e deps, copies .env.example -> .env
make seed    # builds demo.db from the fictional seed data
make demo    # starts the backend and frontend, opens the browser
```

The app runs fully offline (no network needed after `npm install`/`pip install`), with every `.env` value blank.

## What's in it

A full marketing site (`/`) plus two role-specific landing pages (`/suppliers`, `/for-cfos`), and a dashboard app with:

- **Multi-buyer Supplier Control Center** (`/control-center`) - every buyer a supplier sells to, each one's score, outstanding amount, and full payment history, in one place.
- **Buyer Leaderboard** (`/leaderboard`) - every buyer ranked by Payer Score.
- **AI Insights** - plain-language callouts on every score (cached/rule-based, never a live model call).
- **Live Activity Feed** and **Notifications** - built from real `paid_date`/overdue data, not randomised.
- The original 12-page demo flow: onboarding, upload, reconciliation review, payer score, quote builder, pre-PO check, CFO Shield, early-pay simulator, payout, score update, and the method page.

## What's real vs. simulated

| Area | Status |
|---|---|
| GSTR-1 / bank CSV parsing | Real, deterministic parsers (`backend/app/core/parsers.py`) |
| Reconciliation (exact ref, TDS, batch, partial, credit notes, fuzzy) | Real, deterministic engine (`backend/app/core/reconcile.py`) |
| Payer score, lateness buffer, tax-risk math | Real, deterministic, unit-tested (`backend/app/core/`) |
| AI suggestion on unmatched bank rows | Cached text (`data/cache/ai_suggestions.json`); never called live. `scripts/regenerate_ai_cache.py` can refresh it if you set `ANTHROPIC_API_KEY`, but that script is never run during the demo |
| Account Aggregator consent | Simulated (scripted modal), Page 01 |
| Udyam registry lookup | Cached fixture (`data/seed/udyam_cache.json`), not a live API |
| NBFC payout | Simulated success after a delay, Page 09 |
| Deduction Tracker (`/deductions`) | Real classification against the reconciliation engine's own output - no separate heuristic (`backend/app/core/deductions.py`) |
| Compliance Calendar (`/compliance`) | Real due-date math, computed against the frozen `demo_as_of_date` (never the real browser clock) - not today's actual date |
| Shared Dispute Timeline (`/disputes`) | Real, deterministic ordering and validation rules (`backend/app/core/disputes.py`); both parties post to one shared timeline, nothing is sent anywhere |
| Contract Parser (`/contracts`) | Real, rule-based extraction on the uploaded document's own text - regex/keyword matching (`backend/app/core/contracts/`), no model call, nothing leaves the browser/backend pair; never a substitute for legal advice |

## Tests

```bash
make test   # pytest (backend) + Vitest (frontend)
make e2e    # Playwright, against a running app
make lint   # ruff, mypy --strict on core/, ESLint, Prettier
make audit  # pip-audit, npm audit, a basic secret-pattern grep
make check  # lint, test, e2e, audit, in that order
```

## If the demo breaks

| Failure | Response |
|---|---|
| Backend not responding | Check `uvicorn` is running on port 8000; `make dev` restarts both servers |
| Upload fails | Click "Load hero sample" instead of dropping a file |
| Judge's own CSV looks wrong | That's expected for very unusual files - fall back to the hero sample and explain why (fuzzy-only rows go to the unmatched queue, not a crash) |
| Score doesn't move after upload | Confirm `/api/reconcile/run` returned `demo_stage: "established"`; if not, click "Reset demo" and retry |
| Everything is stuck | Click "Reset demo" in the header - restores `demo.db` in under 2 seconds |

Full demo script: `docs/DEMO_SCRIPT.md`. Full build plan and research: `docs/kal-aana-hackathon-plan.md`, `docs/kal-aana-research-guide.md`.
