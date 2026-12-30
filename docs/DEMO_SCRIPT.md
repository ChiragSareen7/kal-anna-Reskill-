# Demo Script (full walkthrough, ~4:00 — trim notes at the bottom for 3:30)

An enthusiastic, full-coverage version: pitch opening with the problem and the solution, then every page in the app, in order. Say the lines in your own words — these are a guide for content and pacing, not a word-for-word script to memorize.

## Opening (0:00–0:25)

**[Energetic. Look at the camera, not the screen, for this part.]**

"Hey! I'm so excited to show you what we built, because this is a problem that's costing Indian MSMEs crores every single year, and almost nobody is building for it.

Here's the deal: a small supplier ships the goods, raises the invoice... and then waits. Sixty days. Ninety days. Sometimes more. And starting this financial year, FY 2026-27, that wait isn't just the supplier's problem anymore — if a buyer doesn't pay an MSME within 45 days, that expense stops being tax-deductible *for the buyer*. Late payment now costs both sides money.

And yet — there's no shared system where both sides see the same truth. No score. No shared contract review. No shared record of a dispute. Everyone's flying blind.

That's exactly what we fixed. This is Kal Aana. Let me show you everything it does."

## Full walkthrough (0:25–3:45)

| Time | Page / route | What's on screen | What you say (~) |
|---|---|---|---|
| 0:25–0:35 | `/` Landing | Headline, two role cards (Supplier / Buyer CFO) | "One app, two sides of the same table. Let's start as the supplier." |
| 0:35–0:50 | `/onboard` Onboarding | 3-step flow, simulated Account Aggregator consent modal | "Onboarding takes two minutes, not weeks. GSTIN, a simulated bank consent — production runs through an NBFC partner's FIU — and you're in." |
| 0:50–1:15 | `/upload` → click **Load hero sample** → **Run reconciliation** | Real GSTR-1 + bank CSV, match meter climbing | "Now the engine. This reads real formats — UTRs, TDS splits, batch payments, partial payments. Watch this run." |
| 1:15–1:35 | `/reconcile` | Match meter at 100%, one AI-suggested row in the unmatched queue | "Math makes every match. AI only steps in on the leftovers — and you can see exactly how confident it is before you confirm anything." |
| 1:35–1:55 | `/supplier` Payer Score | Dial animates PROVISIONAL 540 → ESTABLISHED, high-400s | "And here's the payoff — a real Payer Score, built from over 1,200 bank-verified payment trails. Not a review. Not a star rating. Proof." |
| 1:55–2:08 | `/control-center` Control Center → `/leaderboard` Leaderboard | Every buyer a supplier sells to, scored; buyer leaderboard ranked | "One supplier sells to five buyers? One screen shows every score. And this leaderboard ranks every buyer in the system — so you know who to chase before you even sign." |
| 2:08–2:22 | `/quote` Quote Builder → `/pre-po` Pre-PO Check | Three buffer options; a buyer looked up before signing | "Turn 'they pay late' into a number — a buffer you can put straight into your next quote. And before you ever sign a new PO, check the buyer's score first." |
| 2:22–2:42 | `/cfo` CFO Shield | Day-clock counting to March 31st, at-risk invoice list, scope flags | "Now flip to the buyer's side — the CFO Shield. Same data, completely different story: a live countdown to the tax year-end, and every unpaid MSME invoice at risk of losing its deduction." |
| 2:42–2:50 | `/buyer-center` Buyer Center | Every supplier a buyer owes, with tax exposure totalled | "One dashboard, every supplier, total tax exposure in one number." |
| 2:50–3:05 | `/early-pay` → `/payout` → `/badge` | Toggle invoices, net benefit (can go negative); one-click payout; before/after score dial | "Decide to pay early — we show the honest net cost, and yes, it can go negative, on purpose. One click through our NBFC partner, and the supplier's score moves, live." |
| 3:05–3:25 | `/deductions` Deduction Tracker → `/compliance` Compliance Calendar | Shortfall table tagged TDS / credit note / unexplained; compliance due-dates | "Two more honesty checks. Deduction Tracker catches every short payment and tells you *why* it happened. Compliance Calendar tracks Udyam, returns, certifications — against real due dates, not guesswork." |
| 3:25–3:45 | `/disputes` Shared Dispute Timeline | One feed, both parties posting; "How to Escalate" card | "When something actually goes wrong, it's usually one story on the phone and a different one on WhatsApp. This is one shared timeline both sides post to — and if it needs to escalate, we walk you through the real government portal, step by step." |
| 3:45–4:10 | `/contracts` → upload a flagged contract → `/contracts/:id` | Vault table; card with risk stamp, sourced flags, "view source" | "And here's the one I'm most excited about: the contract itself. Drop in a supply agreement — it's parsed by rules, not a model, so it's the same answer every time. Sixty-day payment terms? Flagged, instantly: 'above the 45-day limit in the MSMED Act.' Click it, and it jumps straight to the exact sentence. Every flag is sourced. Nothing is ever a guess." |

## Close (4:10–4:25)

**[Back to camera.]**

"One score both sides trust. One contract both sides can read. One dispute record nobody can rewrite. That's Kal Aana — the paper trail your supply chain never had.

Thank you!"

Then, if there's time: cut to `/method` for one second as a credibility card — "every number here traces back to a formula, a statute, a rate source. Nothing's a black box."

---

## If you need this under 3:30

This full version runs about 4:10–4:25 depending on your pace. To cut ~45–55 seconds without dropping the differentiators, shorten or cut these to a single sentence each (or skip entirely):

- Control Center + Leaderboard (2:08 block) — skip, or fold into one line: "every buyer and every ranking, in one screen."
- Quote Builder + Pre-PO Check (2:22 block) — same, one line.
- Buyer Center (2:50 block) — skip, mention in passing while on CFO Shield.
- Payout + Badge — compress into "one click, score moves live" inside the Early-Pay beat.

Keep full-length: the opening, Upload→Reconcile, Payer Score, CFO Shield, Disputes, and Contracts — those are the beats that carry the pitch.

## Before you demo

1. `make reset` (or click "Reset demo") so the state is PROVISIONAL 540 / 3 suppliers.
2. Confirm the backend is on port 8000 and the frontend on 5173 (`make demo` does both).
3. Do one full dry run with Wi-Fi off - everything reads from `demo.db` and local files, so it should work identically offline.

## Judge Q&A prep

| Question | Short answer |
|---|---|
| "Cold start - two suppliers?" | PROVISIONAL band, shrinkage to a sector prior, no public number below 5 suppliers / 30 invoices. |
| "Can you legally pull bank data?" | Not directly as an unregulated startup. Production goes through an NBFC partner's FIU; this build uses uploaded files. |
| "Will buyers retaliate against suppliers?" | Classification is judged on the transaction date, and Udyam surrender/reclassification is flagged, not hidden (CFO Shield's scope flags). |
| "Is the tax hook real, or just a deferral?" | Real, and we say "deferral" everywhere, with the non-deductible 3x interest shown and the net benefit allowed to go negative (Early-Pay). |
| "Is the score gameable?" | Only bank-matched UTRs count, and no single supplier can exceed 30% of the weight. |
| "Is the Contract Parser AI?" | No - rule-based regex/keyword matching, same input always gives the same output, and it says "not legal advice" on every card. |
| "What if both sides disagree on the dispute timeline?" | They can't - it's one shared, append-only feed, not two separate views. |

## Failure runbook

| Failure | Response |
|---|---|
| Backend down | Restart with `make dev`; everything is local, nothing depends on the network. |
| Upload fails | Click "Load hero sample" instead of dropping a file. |
| Engine looks slow | The ~2 second bar on the Upload page is intentional pacing, not a hang. |
| Judge/you break something | Click "Reset demo" in the header. State returns in well under a second. |
