# What is Kal Aana? (explained simply)

This document explains the whole project in plain language — no coding knowledge needed. If you want the technical details, see `README.md` and `docs/METHOD.md` instead.

## The problem, in one story

A small factory in Greater Noida makes car parts and sells them to a big car company (we call it "Apex Auto OEM" in this demo — it's made up). The factory has to pay its own workers and buy materials right away. But the big company doesn't pay the factory back for **84 days on average** — even though the law says it should pay within **45 days**.

So the small factory is stuck lending money to a giant company for free, for weeks at a time. Nobody tracks this. Nobody scores the big companies on how slowly they pay. Banks give YOU a credit score based on how well you repay loans — but nobody does the same thing to the big companies that are "borrowing" from their small suppliers by paying late.

## What Kal Aana does

Kal Aana is a score — like a credit score, but for **how fast a company pays its bills**, not how well it repays loans. Two people use it:

1. **The small supplier** uploads their invoices and bank statement. Kal Aana looks at the data and says: "This buyer usually pays you in 84 days, not 45. Here's a buyer-payment-speed score (300–900, like a credit score). Add a small price buffer to your next quote to cover the wait."

2. **The big company's finance team (the CFO)** looks at the same data from their side and sees: "You have ₹X at risk of becoming a tax problem, because a new tax law says if you don't pay small suppliers on time, you can't claim that expense on your taxes this year." This gives the big company a reason to actually pay faster.

Both sides are looking at the **exact same underlying facts** — just from two different angles.

## How the computer figures any of this out

1. The supplier uploads two files: a list of invoices they sent (a government tax filing called GSTR-1) and their bank statement (showing what they actually got paid).
2. The computer matches each payment in the bank statement to the invoice it was for. This is harder than it sounds — sometimes the invoice number is written in the payment note, sometimes it's not; sometimes tax was deducted before paying; sometimes one payment covers five invoices at once. The app has rules for all of these cases, and gives each match a "confidence" level (very sure, pretty sure, a guess).
3. Once we know how long each invoice took to get paid, we combine all of them into one score, from 300 (pays very late) to 900 (pays very promptly) — similar in spirit to a CIBIL score.
4. We also use the same information to calculate a legal/tax angle: if a big company hasn't paid a small supplier by the deadline when the financial year ends, the tax law says they can't deduct that expense this year — it becomes a "deferred" tax cost, not a permanent loss, but it still costs money in the meantime (interest, etc).

## What's real vs. what's pretend in this demo

This is a **hackathon prototype**, built to demonstrate the idea convincingly, not a live product:

- **All the company names, invoices, and bank data are completely made up.** Nothing here is a real company or a real transaction.
- **The math is 100% real and really runs** — the matching engine, the scoring formula, the tax calculations are all genuine code that computes genuine answers from the (fake) data you feed it.
- **Some "integrations" are faked (simulated) on purpose**, because a real hackathon team can't legally connect to real bank systems or the government's MSME registry in a few weeks. Anywhere you see the word "SIMULATED" in the app, that's a stand-in for something that would be a real, regulated connection in a production product (e.g., connecting to your bank, paying through a lending partner).
- **The "AI suggestion" you see for a confusing bank transaction is pre-written**, not generated live by a chatbot — this keeps the demo reliable and avoids depending on a live AI call during a presentation. The core math never depends on AI at all; AI is only ever a *suggestion* a human has to approve.

## Why it's trustworthy, not just a flashy demo

A few deliberate choices make this feel like a real, honest product rather than a sales pitch:

- **It never shows a score unless there's enough data** (at least 5 suppliers and 30 invoices). Below that, it honestly says "not enough data yet" instead of making something up.
- **No single supplier can fake the score** by flooding the system with fast payments — one supplier's data can only count for up to 30% of the total.
- **Every tax number says "deferred," never "saved" or "lost"** — because the honest truth is the buyer just gets the tax deduction later, not never. The app never oversells the point.
- **The early-payment calculator can show a *negative* result** — meaning sometimes paying early just isn't worth it financially, and the app says so honestly instead of hiding bad news.
- **Every externally-sourced number (like the current RBI interest rate) is labeled "unverified"** until someone double-checks it against an official source, so nobody mistakes an estimate for a fact.

## The pieces of the project, in plain terms

- **`backend/`** — the "brain": the Python code that does all the matching, scoring, and tax math, and serves it over the web.
- **`frontend/`** — the actual website you click through: the screens, buttons, charts, and visual design (a "ledger book" look, like a small shop's handwritten account book, modernized).
- **`data/`** and **`config/`** — the fake example data (invoices, bank statements, company list) and the settings (interest rates, legal deadlines, scoring parameters).
- **`scripts/`** — small helper programs, e.g. one that rebuilds the fake demo data from scratch so the demo always starts in the same clean state.
- **`e2e/`** — automated tests that literally click through the whole website like a robot user, to make sure nothing is broken.
- **`docs/`** — all the written explanations (including this one).

## How you'd actually try it

From a terminal, three commands get the whole thing running on your own computer:

```bash
make setup   # installs everything needed
make seed    # creates the fake demo data
make demo    # starts the website and opens it in your browser
```

Then you can click "Load hero sample" on the Upload page and watch the score move live in front of you — that's the core "aha" moment the whole demo is built around.
