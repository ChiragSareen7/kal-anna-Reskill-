# Demo Script (3 minutes)

Adapted from the build plan, Section 8, to the routes actually wired up in this build.

| Time | Page / route | What the judge sees | What you say (~) |
|---|---|---|---|
| 0:00-0:15 | `/` Landing | Headline and two role cards | "A ₹40 lakh supplier waits 84 days. Nobody scores the payer. We do." |
| 0:15-0:35 | `/onboard` Onboarding | Simulated AA consent modal (4 screens, auto-advancing) | "Two minutes. Consent through an Account Aggregator. Production runs via our NBFC partner's FIU." |
| 0:35-1:05 | `/upload` Upload | Click "Load hero sample", then "Run reconciliation" | "Real formats - UTRs, TDS, batch payments. Let's run it." |
| 1:05-1:30 | `/reconcile` Reconciliation | Match meter climbs to 100%. One row sits in the unmatched queue with an AI suggestion; confirm it. | "Math decides. AI only suggests. Watch the confidence on every match." |
| 1:30-1:50 | `/supplier` Payer score | Score animates from PROVISIONAL 540 to ESTABLISHED, high-400s | "Built on 1,200+ bank-verified trails. Not reviews." |
| 1:50-2:10 | `/quote` Quote builder | Three buffer options | "Price the delay honestly. P75 is the prudent quote." |
| 2:10-2:30 | `/cfo` CFO Shield | Day clock, at-risk list, scope flags | "Same data, other screen. The CFO sees the tax risk before 31 March." |
| 2:30-2:45 | `/early-pay` Early-pay simulator | Toggle invoices, net benefit (can go negative) | "This is a deferral, not a gift. We show the net honestly." |
| 2:45-2:55 | `/payout` Payout | One click, simulated success | "One click through our NBFC partner. Simulated here." |
| 2:55-3:00 | `/badge` Score update | Before/after dial, badge | "Suppliers get paid faster. Buyers get a score." |

Linked from every score page: `/method`, the judge-credibility page.

## Before you demo

1. `make reset` (or click "Reset demo") so the state is PROVISIONAL 540 / 3 suppliers.
2. Confirm the backend is on port 8000 and the frontend on 5173 (`make demo` does both).
3. Do one full dry run with Wi-Fi off - everything reads from `demo.db` and local files, so it should work identically offline.

## Judge Q&A prep

| Question | Short answer |
|---|---|
| "Cold start - two suppliers?" | PROVISIONAL band, shrinkage to a sector prior, no public number below 5 suppliers / 30 invoices (Page 04). |
| "Can you legally pull bank data?" | Not directly as an unregulated startup. Production goes through an NBFC partner's FIU; this build uses uploaded files. |
| "Will buyers retaliate against suppliers?" | Classification is judged on the transaction date, and Udyam surrender/reclassification is flagged, not hidden (Page 07 scope flags). |
| "Is the tax hook real, or just a deferral?" | Real, and we say "deferral" everywhere, with the non-deductible 3x interest shown and the net benefit allowed to go negative (Page 08). |
| "Is the score gameable?" | Only bank-matched UTRs count, and no single supplier can exceed 30% of the weight (Page 11). |

## Failure runbook

| Failure | Response |
|---|---|
| Backend down | Restart with `make dev`; everything is local, nothing depends on the network. |
| Upload fails | Click "Load hero sample" instead of dropping a file. |
| Engine looks slow | The ~2 second bar on Page 02 is intentional pacing, not a hang. |
| Judge breaks something | Click "Reset demo" in the header. State returns in well under a second. |
