# Build Notes

Status as of 2026-12-25. Written before Phase 1, per the build brief's "read first" requirement.

## Understanding summary (15 points)

1. **Product:** Kal Aana is a payer credit score (300-900) for big buyers, built from suppliers' own bank-verified payment history, plus a buyer-side tax-risk dashboard built on the same data. Two free/paid sides sharing one truth.
2. **Hero narrative ("The Kal Aana Flip"):** judge uploads a bank CSV live, match-rate meter climbs, Apex's score moves from `PROVISIONAL 540 (3 suppliers)` to `ESTABLISHED 482 (14 suppliers, ~1,240 trails)`, and the buffer quote + CFO at-risk total update from the same event.
3. **Everything is fictional and offline.** Hero buyer is "Apex Auto OEM Ltd (Demo)". No live AA/Udyam/GST/bank/NBFC calls at runtime. Every page carries a "Fictional demo data" footer notice.
4. **Math is deterministic and tested; AI is cosmetic.** Reconciliation, scoring, buffer and tax math are pure functions in `backend/app/core/`, unit-tested against the plan's worked examples. The only "AI" surface is cached suggestion text for unmatched bank rows (`config/ai_suggestions.json`), never called live during the demo.
5. **Legal hook:** MSMED Act s.15 (15/45-day payment deadline) and s.16 (3x Bank Rate monthly-compounded interest, non-deductible) drive the supplier side. Income-tax Act 2025 s.37(2)(g) (successor to s.43B(h)) drives the CFO side: unpaid-at-year-end MSME dues get added back to taxable income — a **deferral**, not a loss, recovered when actually paid. Never say "saved" or "lost" for a tax figure; always "deferred" / "timing cost".
6. **Scope rules for the tax engine:** Udyam class is evaluated **on the transaction date**, not today. MICRO/SMALL included, TRADING flagged REVIEW (lawyers disagree), MEDIUM excluded entirely.
7. **Minimum-N honesty rule:** no public score below 5 suppliers and 30 invoices; below that, show PROVISIONAL with a shrinkage-to-prior value, never a bare number.
8. **Reconciliation engine must handle:** exact invoice-number reference match (conf 1.0), TDS-adjusted exact amount match at 0/1/2/10% (conf 0.9), subset-sum batch splitting (conf 0.7), oldest-first partial allocation, credit-note netting, fuzzy counterparty-only match with AI-suggested invoice (conf 0.5). UTR shapes: NEFT 16 chars, RTGS 22 chars, IMPS 12 digits.
9. **Scoring engine:** volume-weighted median/P75 days-to-pay + open-invoice ageing (right-censored) as features, half-life 180-day exponential time decay, log(1+value) weighting, 30% single-supplier weight cap (anti-gaming), shrinkage to a sector prior with k=10, calibrated sigmoid onto 300-900.
10. **Buffer formula:** `c = rate * excess_days / 365`, `buffer% = c / (1 - c)`. Worked examples to assert in tests: 45-day baseline/84 median -> excess 39 -> buffer 1.63% (~₹65,200 on ₹40L); 15-day baseline -> excess 69 -> buffer 2.92% (~₹1,16,800 on ₹40L).
11. **Net benefit formula (early-pay simulator):** `net = avoided_timing_cost + avoided_s16_interest - (financing_cost + saas_fee)`, and it **can go negative** — the UI must show that honestly, unrounded.
12. **Date-logic resolution (plan's own flagged [VERIFY]):** the deck's "Day 41/39/43" elapsed-days language and the seed table's "days left" column don't share one consistent as-of date. Fixed resolution used here: `demo_as_of_date = 2026-12-24` (from config, never the real clock); hero invoice/acceptance dates are back-calculated from that date so elapsed-since-acceptance equals 41/39/43 days for the three named hero at-risk invoices; every other date (due date, days-left-to-31-Mar, at-risk total) is computed by the engine, never hand-typed in the UI.
13. **At-risk headline is computed, not hard-coded.** Seed 14 total unpaid at-risk invoices (3 named hero rows + 11 more); the "N invoices at risk, ₹X at risk" banner text reads from the engine's sum. It will not necessarily equal exactly ₹1.42 Cr once the 11 extra rows are added — that is expected and correct per the plan's own instruction ("let the engine compute the total").
14. **[CHECK]/[VERIFY] items carried into `config/config.json` with `"verified": false`** and surfaced in the UI wherever that figure is shown (Method page + inline tooltip): RBI Bank Rate 6.25% (eff. 2026-04-01), domestic company tax rate 25.17%, Apex GSTIN checksum. The "67% of claims stuck in UP" research-guide claim is explicitly marked unverified in the research guide itself and is **not used anywhere in the product UI**.
15. **Build sequencing (agreed with the team before coding):** MVP-first — Phases 0 through 6 (config, seed, parsers, reconciliation, scoring/quotes, tax engine, all 12 pages) built straight through to a working offline demo, verifying each phase's exit criteria along the way without stopping for sign-off. Phase 7 hardening (Playwright e2e, the `.claude/agents/e2e-auditor.md` audit pass, docker-compose, strict ruff/mypy/ESLint, `make check`) layered on afterward, once the live demo itself works end to end.

## Design direction

**Direction A — Khata Ledger** (the plan's own default). Warm paper (`#F4EFE4`) background, ink text (`#1C1B19`), safety-orange primary/late (`#E4572E`), ledger-green on-time (`#2F7D5B`), amber provisional (`#E0A526`), deep-navy score dial (`#14213D`). Bricolage Grotesque headlines, Public Sans body, IBM Plex Mono for numbers and invoice IDs. Token source of truth: `frontend/tailwind.config.js`'s `theme.extend.colors`/`fontFamily` — change colors there, not ad hoc in components. Verified visually via Playwright screenshots during the build (score dial, CFO at-risk list, quote builder all render as intended).

## Open [CHECK] / [VERIFY] items (unresolved as of this writing)

| Item | Where it lives | Why it's open |
|---|---|---|
| RBI Bank Rate 6.25% (eff. 2026-04-01) | `config/config.json` -> `bank_rate[].source`, shown on Method page | Plan marks it "[VERIFY] rbi.org.in Bank Rate page"; not independently re-checked here |
| Domestic company tax rate 25.17% | `config/config.json` -> `tax_rate[].source` | Plan marks it "[VERIFY] domestic company, lower regime" |
| ~~Apex Auto OEM GSTIN `09AABCA4821F1Z5`~~ **Resolved: `09AABCA4821F1Z0`** | `data/seed/buyers.json` | Plan marked checksum "[VERIFY]". Running the standard GSTIN mod-36 check-digit algorithm (`scripts/gen_gstin_checksum.py`) on the body `09AABCA4821F1Z` gives check digit `0`, not the plan's `5`. The corrected GSTIN is used everywhere in seed data, docs and the Pre-PO Check page's example input. |
| GSTR-1 field names vs real GST portal schema | `backend/app/core/parsers.py` | Research guide's sample is "structure only"; not verified against the live portal schema |
| "67% of Samadhaan claims stuck in UP" | Research guide only | Explicitly marked [CHECK] in the source doc; deliberately **not** surfaced anywhere in the product |
| Exact text/thresholds of the MSMED (Amendment) Act 2026 | Not yet encoded | Research guide: "[CHECK] We do not yet know the exact new definitions and thresholds" — current build uses the pre-amendment 15/45-day, 3x Bank Rate rule as the plan instructs |
| Whether TRADING suppliers are covered by s.37(2)(g) at all | `backend/app/core/tax.py` scope rule | Research guide: lawyers disagree; built as a REVIEW flag, never auto-included or auto-excluded |
| `docker-compose.yml` / `backend/Dockerfile` / `frontend/Dockerfile` | Repo root, `backend/`, `frontend/` | Written to match the spec's "preferred" container path, but not exercised with an actual `docker compose build` in this session - `make demo` (the real dev-server path) is what's been verified end to end (Playwright, 13/13 passing) |

These stay open at the end of the build too unless a later pass finds a primary source; they are config-driven and UI-flagged, not blocking.

## Phase status as of this writing

Phases 0-6 (config, seed, parsers, reconciliation, scoring/quotes, tax engine, all 12 pages) are built and wired to a real FastAPI backend - verified with 28 backend pytest cases, a 13/13 Playwright e2e smoke suite (every route plus the full "upload hero sample -> score moves from PROVISIONAL 540 to ESTABLISHED" flow), zero `ruff` errors, zero `mypy --strict` errors on `core/`, and zero ESLint errors on the frontend. Phase 7 hardening items not yet done: the `.claude/agents/e2e-auditor.md` agent has been written but not actually *run*; `pip-audit`/`npm audit` have not been executed; axe-core accessibility scanning has not been run; `docs/AUDIT_REPORT.md` does not exist yet. Per the agreed MVP-first sequencing, these are the next steps rather than blockers.
