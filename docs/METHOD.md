# Method and Metrics (plain language)

This is the public explanation behind every number Kal Aana shows. It mirrors the in-app Method page (`/method`) and exists so a judge, a supplier or a buyer's finance team can check our work without reading code.

## 1. How we match a payment to an invoice

We read two files: the supplier's GSTR-1 filing (their raised invoices) and a bank statement (money received). Every bank credit gets tried against the open invoices in this order, stopping at the first one that fits:

1. **Exact reference (confidence 1.0).** The invoice number appears in the bank narration.
2. **Exact amount after TDS (confidence 0.9).** The credit equals an invoice's value minus 0%, 1%, 2% or 10% TDS.
3. **Netted against a credit note (confidence 0.9).** Same as above, but only after subtracting a credit note raised against that invoice.
4. **Batch payment (confidence 0.7).** One transfer that splits across several invoices (recognised by a "BATCH" narration or an invoice-number range).
5. **Partial payment (confidence 0.7).** The credit is less than any open invoice; it's allocated to the oldest match by supplier name, and the rest stays open.
6. **AI suggestion (confidence 0.5).** No reference, no amount match. We suggest the most likely invoice by name similarity, cached text, and **never auto-confirm it** - a person has to confirm or reject.

On our hero/ground-truth fixture (14 bank rows, 17 invoices, one of every case above), this reaches a 100% match rate; the live Method page shows the current run's actual numbers, not a fixed figure.

## 2. How we turn matches into a score (300-900)

1. Take every invoice that's been paid (a "trail"): how many days from acceptance to payment.
2. Weight each trail by **how recent it is** (half-life 180 days - a payment from a year ago counts for much less than one from last month) and **how big it is** (log of the invoice value, so one huge invoice doesn't swamp everything).
3. Cap any single supplier at 30% of the total weight, so one cooperative supplier can't flood the system and swing the score (anti-gaming).
4. Shrink the result toward a sector-average prior (k = 10) so a buyer with little data doesn't get an overconfident number.
5. Add a small penalty if a lot of money is sitting in still-open, ageing invoices.
6. Map the result onto 300-900 with a calibrated curve: paying everyone within 45 days lands near 850+; a typical 84-day payer lands in the 400s-500s.

**No score is shown at all below 5 suppliers and 30 invoices** - that's the minimum-N rule. Below it, we show PROVISIONAL and a shrinkage-based placeholder, not a confident public number.

## 3. The lateness buffer (what a supplier should add to a quote)

```
excess_days = max(0, actual_days_to_pay - baseline_days)
c = borrowing_rate × excess_days / 365
buffer % = c / (1 − c)
```

`baseline_days` is 45 with a written contract, 15 without (MSMED Act, Section 15). We show three options: your median days, your P75 (prudent) days, and what the buffer would be with a 45-day contract - so a supplier can see the value of getting one in writing.

## 4. The tax-risk math (Section 37(2)(g), formerly 43B(h))

If a buyer hasn't paid a micro or small supplier by the legal deadline when the financial year ends, that unpaid amount is added back to taxable income **this year**. It is a **deferral**, not a loss - the deduction comes back the year it's actually paid. We never say "saved" or "lost" for a tax figure.

- **Deferral amount** = at-risk total × tax rate.
- **Section 16 interest** = 3 × RBI Bank Rate, compounded monthly, on the overdue amount - and this interest is itself not deductible.
- **Early-pay net benefit** = avoided timing cost + avoided Section 16 interest − (financing cost + SaaS fee). This **can be negative** - paying something very early, well before it would ever become overdue, can cost more in financing than it saves. We show that honestly rather than floor it at zero.

## 5. Who counts (scope rules)

- **Micro and Small** suppliers: included.
- **Trading** activity: flagged **REVIEW** - tax advisers disagree on whether the rule covers pure trading businesses, so we don't decide for you.
- **Medium** suppliers: excluded - the MSMED Act's payment rule doesn't cover them.
- Size is judged **on the transaction date**, not today's status - so a buyer can't make a late payment disappear by pressuring a supplier to change its registered size after the fact. An unknown classification (e.g. after a supplier surrenders its Udyam registration) is also REVIEW, never silently included or excluded.

## 6. What's unverified, on purpose

The RBI Bank Rate, the domestic company tax rate, and a couple of other externally-sourced figures are marked `"verified": false` in `config/config.json` and shown with a "Source: unverified" tag everywhere they appear, including the Method page. See `docs/BUILD_NOTES.md` for the full list and why each one is still open.
