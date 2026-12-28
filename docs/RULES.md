# Rules

These rules govern every round of work on Kal Aana from this point forward. Later rounds should read this file instead of having the rules repeated to them.

1. **Zero Regression.** No existing route, calculator, dropdown, reset button, drawer or reconciliation feature may break. Restyle or extend only.
2. **Fictional data only.** Every company, GSTIN, UTR, invoice and person is invented. New pages show: "All data on this site is fictional demo data. No real companies, suppliers or payments are represented."
3. **No live calls.** No model, API or network call at runtime. Everything is deterministic.
4. **Honesty.** Tax figures say "deferred", never "saved" or "lost". Legal readings say "flagged for review", never "illegal" or "legal advice". Scores keep their as-of date, minimum-N notice (5 suppliers, 30 invoices) and method link.
5. **Plain language on screen.** Use `.eyebrow` for small labels and mono font for numbers, dates, GSTINs, UTRs and clause numbers.
6. **Living Ledger design only.** Use tokens from `tailwind.config.js`. No dark backgrounds, neon, gradient text, sparkle icons or blurred shadows. Reuse `Stamp`, `DayCliffBar`, `LedgerStrip`, `LedgerBarList`, `ui.tsx`. Add no component library. Respect `prefers-reduced-motion`. Every page works at 390px with no horizontal scroll.
7. **Config.** Every new tunable goes in `config/config.json` with `source` and `verified` fields.
