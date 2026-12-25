# **KAL AANA: Hackathon Build Plan** 

*Status as of 24 Dec 2026\. Team Maverick: Kamakshi and Chirag.*

**How to use this doc:** Paste the sections into Google Docs in order. Code blocks paste as monospace. All demo data is fictional and labelled as such. Items marked **\[VERIFY\]** must be checked before judging.

---

## **0\. Decision Summary**

| Item | Decision |
| ----- | ----- |
| Path | Option 2: Balanced "Sweet Spot" (real reconciliation and scoring, dual-sided UI) |
| AI touch | LLM suggests matches for the unmatched queue. Outputs are pre-cached for the demo. Math stays deterministic. |
| Demo length | 3 minutes, plus 1 minute of Q\&A |
| Stack | React (Vite), Tailwind, shadcn/ui, Recharts, FastAPI, pandas, rapidfuzz, SQLite (`demo.db`) |
| Core promise | "Upload a bank file live. The score moves. The CFO sees the tax risk." |
| Data | 100% fictional. Hero OEM is "Apex Auto OEM Ltd (Demo)" with a disclaimer on every screen. |

**Note on "MSP":** I read this as **MVP** (Minimum Viable Product). Section 3 defines it.

---

## **1\. One-Line Pitch and Hook**

**One-liner:** *Kal Aana is the credit score for payers. Banks score the people who borrow. We score the big companies who borrow from their suppliers.*

**Opening hook (say first, 10 seconds):**

> "A ₹40 lakh auto-component supplier in Greater Noida waits 84 days to get paid. That's ₹35 lakh of their own money, funding an OEM for free. Nobody has ever given that OEM a score. Watch us do it live."

---

## **2\. Selling Points**

1. **Live, not slides.** The judge uploads a messy bank file and watches the score change in front of them.  
2. **Payers get scored, like borrowers.** Fills a gap no CIBIL-style product covers.  
3. **Two screens, one truth.** The supplier sees the quote buffer. The CFO sees the tax risk. Both come from the same data.  
4. **Turns a legal rule into a sales trigger.** Section 37(2)(g) (formerly 43B(h)) makes late MSME payments a tax problem for the buyer, and that makes the CFO a buyer.  
5. **Free for suppliers.** Adoption comes from the supplier side. Revenue comes from enterprises and lenders.  
6. **Built on real formats.** GSTR-1 JSON, NEFT/RTGS/IMPS UTRs, Udyam classification.  
7. **Judges can break it.** Upload your own CSV. The reconciliation engine still works.

---

## **3\. X Factor and MVP**

### **3A. The X Factor: "The Score Moves Live"**

**Name:** *The Kal Aana Flip*

**What it is:** A judge drops in a bank statement the team has never seen. Within seconds:

* The engine matches UTRs to invoices (match-rate meter climbs to \~92%).  
* The Apex score moves from **PROVISIONAL 540 (3 suppliers)** to **ESTABLISHED 482/900 (14 suppliers, 1,240 trails)**.  
* The buffer quote and the CFO's at-risk total update on the same screen.

**Why it wins:** Most hackathon projects show dashboards with fixed numbers. This one reacts to input, shows its confidence level, and shows its own limits. That is what a judge can't dismiss as a mock-up.

**Supporting X factors (use if time allows):**

* **"Tax-ready for Form 26":** A one-click export showing the disallowable amount and interest for item 33\.  
* **"Prudent quote":** The buffer uses P75 days-to-pay, not the median, so the supplier never under-prices.  
* **"Anti-gaming":** The score ignores any payment that doesn't match a bank UTR. Judges will ask about gaming, and the answer is built in.

### **3B. MVP Definition**

**IN scope (must work on stage):**

* Supplier view: GSTIN lookup, live score card, buffer quote (3 options).  
* Upload page: GSTR-1 JSON and bank CSV, match-rate meter.  
* Reconciliation review: matched list, unmatched queue with cached AI suggestions.  
* CFO Shield: at-risk list, year-end banner, early-pay simulation, net-benefit calculation.  
* Metrics screen: match rate against synthetic ground truth.  
* Reset Demo button.

**OUT of scope (simulate or skip):**

* Real Account Aggregator consent (scripted modal only).  
* Live Udyam API (cached records).  
* Real NBFC disbursement (simulated success).  
* ERP integration (a "Connected" tile).  
* Real payments, authentication, multi-user roles, production security.

---

## **4\. Workflow Diagram: Page Map and User Flow**

### **4A. Mermaid (paste into any Mermaid renderer, or view in the artifact)**

```
flowchart TD
    A[00 Landing: Choose Role] --> B{Who are you?}
    B -->|Supplier| C[01 Supplier Onboarding]
    B -->|Buyer CFO| J[07 CFO Shield Dashboard]
    C --> C1[AA Consent Modal - simulated]
    C1 --> D[02 Upload: GSTR-1 JSON + Bank CSV]
    D --> E[03 Reconciliation Review]
    E --> E1[Unmatched Queue - AI suggestions cached]
    E1 --> E
    E --> F[04 Supplier Dashboard: Payer Score]
    F --> G[05 Quote Builder: Lateness Buffer]
    F --> H[06 Pre-PO Check: Apex GSTIN]
    H --> F
    J --> K[08 At-Risk List and Year-End Banner]
    K --> L[09 Early-Pay Simulator]
    L --> M[10 NBFC Payout Mock - Success]
    M --> N[11 Score Update and Badge]
    D -. "Live demo: judge uploads own CSV" .-> E
    E -. "Score recomputes" .-> F
    F -. "Same data" .-> J
    X[12 Metrics and Method Page] -. "Linked from every score" .- F
    X -.- E
    X -.- J
```

### **4B. Text Flow (safe to paste into Google Docs)**

```
[00 Landing: pick role]
        |
        +--> SUPPLIER SIDE                          +--> CFO SIDE
        |                                           |
[01 Onboarding] --> [AA consent modal (simulated)]  |
        |                                           |
[02 Upload GSTR-1 + Bank CSV] ---------------------+ (same data)
        |
[03 Reconciliation Review] <--> [Unmatched queue: AI suggestions]
        |                                           |
[04 Payer Score (482/900)]                          |
        |                                           |
[05 Quote Builder: buffer 1.6% / 2.9%]              |
        |                                           |
[06 Pre-PO Check: Apex GSTIN] (loops back to 04)    |
                                                    |
                                  [08 CFO Shield: at-risk list + year-end banner]
                                                    |
                                  [09 Early-pay simulator: net benefit]
                                                    |
                                  [10 NBFC payout mock: success state]
                                                    |
                                  [11 Score update + Verified Prompt Payer badge]

Always available: [12 Method and Metrics page] linked from every score.
Global: [Reset Demo] button in header restores demo.db.
```

### **4C. Build Order (what gets built first)**

1. Page 02 and 03 (data in, matching out). This is the core "aha."  
2. Page 04 (score). Page 05 (quote).  
3. Page 08 to 11 (CFO Shield flow).  
4. Page 01 and 00 (polish and onboarding story).  
5. Page 12 (method page, judge credibility).

---

## **5\. Page-by-Page Specification**

### **Page 00: Landing**

* **Purpose:** Set the story in 5 seconds.  
* **Elements:** Headline "Late payment finally has a price tag." Two role cards: **Supplier (Free)** and **Buyer CFO (SaaS)**. A "Reset Demo" button in the header.  
* **Interactions:** Click a role card. Click "Reset Demo" (restores `demo.db`, shows a confirmation toast).  
* **Data:** None.  
* **Disclaimer footer:** "All data is fictional demo data."

### **Page 01: Supplier Onboarding**

* **Purpose:** Show "free, two minutes, zero manual complaints."  
* **Elements:** Step 1 (GSTIN entry, pre-filled with the demo supplier), Step 2 (AA consent: Connect bank), Step 3 (Upload files).  
* **Interactions:**  
  * Click "Connect bank via Account Aggregator": opens the scripted consent modal (4 screens, auto-advancing). Ends on "Consent granted (SIMULATED)".  
  * Pre-filled supplier: **Shree Precision Auto (Micro)** or **Noida Gears & Forgings (Small)**.  
* **Data:** Supplier master record (Section 6).  
* **Label:** "Simulated AA consent. Production runs via our NBFC partner's FIU."

### **Page 02: Upload**

* **Purpose:** The live "aha." Judges drop in files.  
* **Elements:** Two drop zones: **GSTR-1 JSON** and **Bank CSV**. A "Load hero sample" button. A "Use your own CSV" option.  
* **Interactions:**  
  * Drop a file: shows row count, detected format (NEFT, RTGS, IMPS), and any bad-row warnings in plain English.  
  * "Run reconciliation" button starts the engine. A progress bar runs for about 2 seconds.  
  * Malformed rows show readable errors, not stack traces.  
* **Data out:** Parsed invoice count, UTR count, dropped-row count (should be 0 for the hero file).

### **Page 03: Reconciliation Review**

* **Purpose:** Show the engine working and where it's uncertain.  
* **Elements:**  
  * Match-rate meter (large number, animated).  
  * Tabs: **Matched** (with confidence badge: EXACT\_REF 1.0, EXACT\_AMOUNT\_TDS 0.9, SUBSET\_SUM 0.7, FUZZY 0.5), **Unmatched queue**, **Batch payments**.  
  * Unmatched queue shows the AI suggestion (cached) and a **Confirm** or **Reject** button.  
* **Interactions:**  
  * Click a matched row: opens the invoice-to-UTR detail (amount, TDS deducted, expected vs actual credit).  
  * Confirm an AI suggestion: match moves to Matched, meter updates, score recalculates.  
  * Reject: moves to a manual queue, meter unchanged.  
* **Data:** Matches with confidence and method. Unmatched invoices with AI suggestion text and suggested UTR.  
* **Label on AI suggestions:** "Suggested by AI, confirmed by you. Math is deterministic."

### **Page 04: Supplier Dashboard (Payer Score)**

* **Purpose:** The score, with its honesty built in.  
* **Elements:**  
  * Score card: **482 / 900**, band **HIGH DELAY RISK**, confidence **ESTABLISHED** (or **PROVISIONAL** before the upload).  
  * Stat tiles: Median pay time (84 days), 45-day compliance (18%), verified invoices (1,240 UTRs), 90-day trend (+9 days, worsening).  
  * Chart: days-to-pay distribution (Recharts histogram), with the 45-day line.  
  * As-of date and "View methodology" link (goes to Page 12).  
  * Minimum-N notice when below threshold.  
* **Interactions:**  
  * Before upload: shows **PROVISIONAL 540 (3 suppliers)** with a dashed-border band.  
  * After upload: the score animates to 482 and the band changes to ESTABLISHED.  
  * Hover the histogram bars: shows invoice counts.  
* **Data:** BuyerScore object (Section 6).

### **Page 05: Quote Builder (Lateness Buffer)**

* **Purpose:** The price the supplier should quote.  
* **Elements:**  
  * Inputs: invoice value (default ₹40,00,000), annual rate (default 15%), agreed-days baseline (**45 with written contract** or **15 without**), median and P75 days-to-pay.  
  * Three-option picker: **Median**, **P75 (prudent)**, **45-day baseline**. Each shows the buffer % and the rupee amount.  
  * Formula box (always visible).  
  * "Ask buyer to opt into Verified 30-Day Early-Pay Escrow" button (simulated, shows "Request sent").  
* **Interactions:** Change the baseline toggle and watch the buffer recalculate. Select an option to copy the quote line.  
* **Formula shown on screen:** `buffer % = c / (1 − c), where c = rate × excess_days / 365`

### **Page 06: Pre-PO Check**

* **Purpose:** The supplier checks a buyer before accepting a PO.  
* **Elements:** GSTIN input field, a "Check" button, result card (same layout as Page 04).  
* **Interactions:**  
  * Enter `09AABCA4821F1Z5` (Apex, demo): shows the full score card.  
  * Enter any other GSTIN: shows "Not enough verified data. Score available after 3 suppliers." This is honest and good for judges to see.  
* **Data:** BuyerScore lookup by GSTIN.

### **Page 07: CFO Shield (Buyer Dashboard)**

* **Purpose:** The buyer-side sales hook.  
* **Elements:**  
  * **Year-end banner:** "Days to 31 March: \[N\]. Items at risk: \[count\]. Amount at risk: ₹\[total\]."  
  * **Data-quality banner** (shown when acceptance dates are inferred): "Clock uses invoice date. Confirm acceptance dates for accurate results."  
  * At-risk list: supplier, Udyam type, activity, amount, days elapsed, days left.  
  * Scope flags: MICRO and SMALL included. TRADING flagged REVIEW. MEDIUM excluded.  
* **Interactions:**  
  * Sort by days left.  
  * Click a row: opens the invoice detail (due date, Udyam class on transaction date).  
  * "Pay early via partner NBFC" button goes to Page 08\.  
* **Data:** CFOTaxRiskAlert object (Section 6).

### **Page 08: Early-Pay Simulator**

* **Purpose:** Show the net benefit honestly.  
* **Elements:**  
  * Checkboxes to select invoices (pre-selected: the top three).  
  * Output panel: **Tax deferred** (₹), **Section 16 interest avoided** (₹), **Financing cost** (₹), **SaaS fee** (₹), **Net benefit** (₹).  
  * Caption: "This is a timing deferral, not permanent tax savings."  
* **Interactions:** Toggle invoices and watch the numbers update. The net benefit can go negative. Show that honestly.  
* **Formula box:** `net benefit = avoided timing cost + avoided s.16 interest − (financing cost + SaaS fee)`

### **Page 09: NBFC Payout Mock**

* **Purpose:** The one-click moment.  
* **Elements:** Summary card (invoices, amount, NBFC name as "Partner NBFC (Demo)"), "Confirm and pay" button, processing animation.  
* **Interactions:** Click. Three-second simulated callback. Success state: "Settled within 45 days. Tax deferral recorded."  
* **Label:** "Simulated. No money moves."

### **Page 10: Score Update and Badge**

* **Purpose:** Close the loop. Show the score improving.  
* **Elements:** Before-and-after score (482 to 820 target in the deck, or whatever the engine computes), "Verified Prompt Payer" badge, Form 26 export button.  
* **Interactions:** Click "Export Form 26 item 33 (preview)": shows a table with disallowable amount and interest figures. Print or download as CSV.

### **Page 11: Method and Metrics (Judge Credibility Page)**

* **Purpose:** Answer the hard questions before they're asked.  
* **Elements:**  
  * Match rate on synthetic ground truth (e.g., 92% overall, by confidence band).  
  * Score formula and parameters (half-life 180 days, log weighting, 30% supplier cap, k \= 10 shrinkage).  
  * Legal basis: Section 37(2)(g), Income-tax Act 2025 (formerly 43B(h), 1961 Act). MSMED s.15 and s.16.  
  * Minimum-N rule: 5 suppliers and 30 invoices before a public number.  
  * Data-as-of dates for every external figure.  
* **Interactions:** Expand each section. Downloadable one-page methodology PDF (optional).

---

## **6\. Seed Data Pack (Copy-Paste Ready)**

> **Rule:** Every name, GSTIN, UTR and invoice number below is **fictional**. Generate valid GSTIN check digits with a script before the demo. Do not present these as real companies.

### **6A. Hero Buyer**

| Field | Value |
| ----- | ----- |
| Buyer name | Apex Auto OEM Ltd (Demo) |
| GSTIN | 09AABCA4821F1Z5 (**\[VERIFY\]** checksum. State code 09 \= Uttar Pradesh, matching Greater Noida) |
| Location | Greater Noida, UP |
| Sector | Auto OEM (anchor) |
| Synthetic data window | Apr 2025 to Dec 2026 |
| Disclaimer | "Fictional buyer for demonstration only." |

### **6B. Supplier Master (12 suppliers, all fictional)**

| \# | Supplier (Demo) | Udyam Type | Activity | Agreed Days | Written Contract | Role in Demo |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| 1 | Shree Precision Auto | Micro | Manufacturing | 45 | Yes | Hero at-risk, Day 41 |
| 2 | Noida Gears & Forgings | Small | Manufacturing | 45 | Yes | Hero at-risk, Day 39 |
| 3 | Kaveri Fasteners | Micro | Manufacturing | 45 | Yes | Hero at-risk, Day 43 |
| 4 | Ecotech Stamping Works | Micro | Manufacturing | 45 | Yes | Standard |
| 5 | Phase-II Die Casters | Small | Manufacturing | 45 | Yes | Standard |
| 6 | Sector-62 Wire Harness Co | Micro | Manufacturing | 30 | Yes | Short-terms example |
| 7 | Dadri Rubber Components | Micro | Manufacturing | 45 | Yes | Standard |
| 8 | Surajpur Machining Hub | Small | Manufacturing | 45 | Yes | Standard |
| 9 | Hindon Logistics Services | Micro | Services | 45 | Yes | Services example |
| 10 | Greater Noida Tooling Tech | Micro | Manufacturing | 15 | No | No-contract (15-day) example |
| 11 | Trader Bros Hardware (Demo) | Micro | **Trading** | 45 | Yes | REVIEW flag example |
| 12 | Vardhman Medium Forge (Demo) | **Medium** | Manufacturing | 45 | Yes | Excluded from scope example |

### **6C. At-Risk Invoices (CFO Shield hero set)**

| Invoice No. | Supplier | Amount (₹) | Invoice Date | Acceptance Date | Due Date | Status on 24 Dec 2026 | Days Left (demo as-of) |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| APX/25-26/0412 | Shree Precision Auto | 42,00,000 | 2026-11-14 | 2026-11-14 | 2027-01-28 | Unpaid | 4 |
| APX/25-26/0398 | Noida Gears & Forgings | 58,50,000 | 2026-11-16 | 2026-11-16 | 2027-01-30 | Unpaid | 6 |
| APX/25-26/0421 | Kaveri Fasteners | 41,50,000 | 2026-11-12 | 2026-11-12 | 2027-01-26 | Unpaid | 2 |

> **\[VERIFY\] Date logic:** The deck's "Day 41 / 39 / 43" and "days left before March 31" do not fit one consistent timeline. Before the demo, pick one as-of date and back-calculate every invoice date from it. Use the engine's output for every number on screen. The demo as-of date should be fixed in config, not the real clock.

**Total at-risk for the hero set:** Compute it in the engine. The three rows above sum to ₹1,42,00,000 (₹1.42 Cr). Add 11 more unpaid invoices in the seed so the "14 invoices" headline is true, and let the engine compute the total. Otherwise change the headline to "3 invoices, ₹1.42 Cr."

### **6D. GSTR-1 B2B Sample (structure only, fill from generator)**

```json
{
  "gstin": "09AABCA4821F1Z5",
  "fp": "122026",
  "b2b": [
    {
      "ctin": "09AABCS1234K1Z2",
      "inv": [
        {
          "inum": "SPA/25-26/0412",
          "idt": "14-11-2026",
          "val": 4200000.00,
          "pos": "09",
          "rchrg": "N",
          "inv_typ": "R",
          "itms": [
            {
              "num": 1,
              "itm_det": { "txval": 3559322.03, "rt": 18.0, "iamt": 0, "camt": 320338.98, "samt": 320338.98, "csamt": 0 }
            }
          ]
        }
      ]
    }
  ],
  "cdnr": []
}
```

**Notes for the generator:**

* `ctin` is the **supplier's** GSTIN in the sample above, which is a placeholder. In the real format, the buyer's GSTIN is the key for buyer scoring. Keep the mapping consistent in code.  
* `idt` is **dd-mm-yyyy**.  
* Add 2 to 3 `cdnr` (credit note) entries for the netting test.  
* **\[VERIFY\]** Field names against the GST portal's GSTR-1 schema before you export the sample.  
* Generate the GSTINs with valid checksums. Do not copy the placeholder values above.

### **6E. Bank CSV Sample (hero file, 14 rows)**

```
txn_id,value_date,narration,debit,credit,balance
B001,2026-11-29,NEFT/HDFC261129001234/APEX AUTO OEM LTD/APX/25-26/0301,0,4000000,6200000
B002,2026-12-01,RTGS/HDFCR26120100987654321/APEX AUTO OEM LTD/SPA 0398,0,5580000,11780000
B003,2026-12-02,NEFT/HDFC261202002211/KAVERI FASTENERS PYMT,0,3985000,15765000
B004,2026-12-03,IMPS/609812345678/APEX AUTO OEM/INV 0404-0408 BATCH,0,12200000,27965000
B005,2026-12-04,NEFT/HDFC261204003318/APEX AUTO OEM LTD/APX/25-26/0377,0,2100000,30065000
B006,2026-12-05,RTGS/HDFCR26120500456789012/APEX AUTO OEM/SHREE PRECISION,0,3780000,33845000
B007,2026-12-08,NEFT/HDFC261208005523/APEX AUTO OEM LTD/GEARS FORG PART,0,4120000,37965000
B008,2026-12-09,NEFT/HDFC261209006614/APEX AUTO OEM LTD,0,1850000,39815000
B009,2026-12-10,IMPS/609812349901/APEX AUTO OEM/APX-0311 PART,0,950000,40765000
B010,2026-12-11,NEFT/HDFC261211007781/APEX AUTO OEM LTD/APX 0355,0,2680000,43445000
B011,2026-12-12,NEFT/HDFC261212008842/APEX AUTO OEM,0,1200000,44645000
B012,2026-12-15,RTGS/HDFCR26121500112233445/APEX AUTO OEM LTD/SUB-BATCH 3,0,6550000,51195000
B013,2026-12-16,NEFT/HDFC261216009955/APEX AUTO OEM LTD/APX/25-26/0296,0,3010000,54205000
B014,2026-12-18,NEFT/HDFC261218010066/APEX AUTO OEM LTD/DADRI RUBBER,0,1470000,55675000
```

**Built-in test cases (keep these on purpose):**

* **TDS short payment:** B003 and B011 reflect a 2% TDS deduction. The engine should match them through the TDS-adjusted amount (confidence 0.9).  
* **Batch payment:** B004 covers several invoices. Subset-sum should split it (confidence 0.7).  
* **Partial payment:** B009 is part of an invoice. Allocate it and show the residual.  
* **Exact reference:** B001 and B002 quote an invoice number (confidence 1.0).  
* **Fuzzy only:** B008 has no invoice number. It goes to the unmatched queue with an AI suggestion.

**Note:** The sample rows are illustrative. Regenerate them so every UTR is 16, 22 or 12 characters as its mode requires.

### **6F. UTR Format Rules (for the parser)**

| Mode | Length | Example shape (fictional) |
| ----- | ----- | ----- |
| NEFT | 16 characters | `HDFC261129001234` (4-letter bank code \+ 12 characters) |
| RTGS | 22 characters | `HDFCR26120100987654321` |
| IMPS | 12 digits | `609812345678` |

### **6G. Udyam Cache (30 records, fictional)**

Store as `udyam_cache.json`. Keys: `gstin`, `enterprise_type`, `activity`, `nic_2digit`, `classification_year`, `valid_from`, `valid_to`.

Include:

* 3 hero suppliers with **Micro/Small** status in 2026 classification year.  
* 1 supplier that changed class mid-year (to test "transaction-date classification").  
* 1 supplier that surrendered its Udyam registration (to test the "surrender event" flag).  
* 2 Trading-activity records (to test REVIEW).  
* 1 Medium record (to test exclusion).

### **6H. Config Tables (dated, never hard-coded)**

```json
{
  "bank_rate": [
    { "effective_from": "2026-04-01", "rate_pct": 6.25, "source": "[VERIFY] rbi.org.in Bank Rate page" }
  ],
  "s16_multiplier": 3,
  "tax_rate": [
    { "effective_from": "2026-04-01", "rate_pct": 25.17, "source": "[VERIFY] domestic company, lower regime" }
  ],
  "statute": {
    "from_fy_2026_27": "Section 37(2)(g), Income-tax Act 2025",
    "before_2026_27": "Section 43B(h), Income-tax Act 1961"
  },
  "demo_as_of_date": "2026-12-24",
  "borrowing_rate_default": 0.15,
  "baseline_days_options": [15, 45],
  "minimum_n": { "suppliers": 5, "invoices": 30 },
  "score_params": {
    "half_life_days": 180,
    "value_weight": "log(1 + invoice_value)",
    "supplier_weight_cap": 0.30,
    "shrinkage_k": 10,
    "score_min": 300,
    "score_max": 900
  },
  "scope_rules": {
    "include": ["MICRO", "SMALL"],
    "review": ["TRADING"],
    "exclude": ["MEDIUM"]
  }
}
```

**\[VERIFY\]** the Bank Rate and tax rate on the official sources before the demo. The 6.25% figure comes from an unrated source.

### **6I. Score Output Example (what the engine returns)**

```json
{
  "buyer_gstin": "09AABCA4821F1Z5",
  "buyer_name": "Apex Auto OEM Ltd (Demo)",
  "score": 482,
  "band": "HIGH_DELAY_RISK",
  "confidence": "ESTABLISHED",
  "n_suppliers": 14,
  "n_invoices": 1240,
  "median_days": 84,
  "p75_days": 97,
  "pct_within_45": 0.18,
  "trend_90d_days": 9,
  "as_of": "2026-12-24",
  "methodology_version": "v1.0"
}
```

---

## **7\. Calculation Reference (with Worked Examples)**

### **7A. Lateness Buffer**

`c = rate × excess_days / 365`, then `buffer % = c / (1 − c)`

| Scenario | Baseline | Median Days | Excess Days | c | Buffer % | Rupee Amount on ₹40L |
| ----- | ----- | ----- | ----- | ----- | ----- | ----- |
| Deck example (no contract) | 15 | 84 | 69 | 2.84% | **2.92%** | ₹1,16,800 |
| Written 45-day contract | 45 | 84 | 39 | 1.60% | **1.63%** | ₹65,200 |

**Use on slide:** "Buffer is an input. The deck's 2.85% is the no-contract example. The 45-day contract figure is 1.6%."

### **7B. Section 16 Interest (illustrative)**

* Rate: 3 × Bank Rate \= 3 × 6.25% \= **18.75% p.a.** (verify)  
* Monthly rate: 18.75% ÷ 12 \= **1.5625%**, compounded monthly.  
* Interest is **not deductible**.

### **7C. Tax Deferral (illustrative)**

* At-risk ₹1.42 Cr × 25% \= **₹35.5 lakh** added back in the year. This is a **deferral**, not a loss.  
* Deduction is allowed in the year the amount is actually paid.  
* **Show on screen:** "₹35.5L deferred. Deduction restored on payment."

### **7D. Early-Pay Net Benefit**

`net = avoided_timing_cost + avoided_s16_interest − (financing_cost + saas_fee)`

Use the engine output. Let the net be negative when the numbers warrant it, and show it. That honesty will score well with judges.

### **7E. Payer Score Mapping**

* Composite features: volume-weighted median days, value-weighted share paid within 45 days, P90 delay, 90-day trend, open-invoice ageing (right-censored), dispute rate.  
* Time decay: `w = 0.5^(age_days / 180)`  
* Shrinkage: `posterior = (n × x̄ + k × prior) / (n + k)`, with k \= 10\.  
* Map to 300 to 900 with a calibrated sigmoid. Calibrate so 100% within 45 days is near 850+, and median 84 days lands in the 400s to 500s.

---

## **8\. Demo Script (3 Minutes)**

| Time | Page | What the judge sees | What you say (≈) | Backup action |
| ----- | ----- | ----- | ----- | ----- |
| 0:00–0:15 | 00 Landing | Headline and two role cards | "A ₹40 lakh supplier waits 84 days. Nobody scores the payer. We do." | None |
| 0:15–0:35 | 01 Onboarding | Consent modal (simulated) | "Two minutes. Consent through Account Aggregator. Production runs via our NBFC partner." | Skip modal if slow |
| 0:35–1:05 | 02 Upload | Drop GSTR-1 and bank CSV, click Run | "Real formats. UTRs, TDS, batch payments. Let's run it." | Use the pre-loaded hero file |
| 1:05–1:30 | 03 Reconciliation | Match meter climbs. Unmatched queue shows AI suggestion. Confirm one. | "Math decides. AI only suggests. Watch the confidence on every match." | Cached AI suggestions |
| 1:30–1:50 | 04 Payer Score | Score animates from 540 to 482, ESTABLISHED | "482 out of 900\. Built on 1,240 bank-verified trails. Not reviews." | Pre-computed snapshot |
| 1:50–2:10 | 05 Quote Builder | Three buffer options | "Price the delay honestly. P75 is the prudent quote." | None |
| 2:10–2:30 | 07 CFO Shield | Year-end banner, at-risk list | "Same data, other screen. The CFO sees ₹1.42 Cr at risk before 31 March." | Pre-loaded banner |
| 2:30–2:45 | 08 Early-Pay | Toggle invoices, net benefit | "This is a deferral, not a gift. We show the net, including when it's negative." | None |
| 2:45–2:55 | 09 Payout | One click, success state | "One click through our NBFC partner. Simulated here." | Recorded clip |
| 2:55–3:00 | 10 Badge | Score update and badge | "Suppliers get paid faster. Buyers get a score. Kal Aana makes 'kal aana' expensive." | None |

### **8A. Judge Q\&A Prep (answers that map to the build)**

| Likely question | Short answer | Where to show it |
| ----- | ----- | ----- |
| "Cold start. Two suppliers?" | Provisional band, shrinkage to a sector prior, no public number below minimum-N. | Page 04, PROVISIONAL state |
| "Can you legally pull bank data?" | Not as an unregulated startup. Production goes through our NBFC partner's FIU. MVP uses uploaded files. | Page 01 label, Page 11 |
| "Will OEMs retaliate?" | Classification is on transaction date. We flag Udyam surrender and reclassification to traders. The score is passive. | Page 07 scope flags |
| "Defamation?" | Gated access for suppliers. Factual statistics only. Minimum-N. Right of reply. Documented method. | Page 11 |
| "Is the tax hook real? It's only a deferral." | Yes. We show the deferral and the non-deductible 3× interest, and the net benefit can be negative. | Page 08 |
| "TReDS already exists." | TReDS depends on buyer acceptance and volume per seller is falling. We feed TReDS, we don't replace it. | Verbal |
| "Is the score gameable?" | Only bank-matched UTRs count, and a 30% supplier cap blocks coordinated clusters. | Page 11 |

---

## **9\. Failure Runbook**

| Failure | Response |
| ----- | ----- |
| Backend down | Switch to the pre-computed JSON snapshot. Say "Running offline snapshot for speed." |
| Upload fails | Click "Load hero sample." Skip the live drop. |
| Engine slow | Show the cached match results and the progress bar. |
| Network out | Everything runs locally from `demo.db`. Test this before judging. |
| Total failure | Play the 3-minute backup recording. Narrate over it. |
| Judge breaks something | Click "Reset Demo." Keep talking. |

**Rules:** Never demo on untested Wi-Fi. Keep a local copy of `demo.db` and the backup video on the laptop. Run one full dry run with the network disabled.

---

## **10\. Deck Fixes Before Judging**

| Slide | Current | Fix |
| ----- | ----- | ----- |
| 1 | "34.1% claims stuck, 87,525 cases" | 84,277 pending of 2,56,892 filed (32.8%), PIB data as of 15-12-2026 |
| 1, 6 | "Section 43B(h), active since April 2024" | FY 2026-27 onward: Section 37(2)(g), Income-tax Act 2025\. Show both labels. |
| 3, 5 | "2.85% buffer" | Label as the 15-day no-contract example. 45-day contract: 1.63%. |
| 4, 5 | "Saves ₹32L+" and "₹35.5L tax hit" | Pick one number and reconcile it. Use "deferred" language. |
| 4, 6 | "Pays ₹35.5L extra tax" as permanent | "Deduction deferred until paid. True cost is timing plus non-deductible 3× interest." |
| 4, 5 | Real-looking "Apex Auto OEM Ltd" | Rename to "Apex Auto OEM Ltd (Demo)" and add a fictional disclaimer. |
| 5, 6 | "14 invoices, ₹1.42 Cr" with top three summing to ₹1.42 Cr | Engine computes the total from the seeded rows. Fix the headline to match. |
| 7 | "AA via Setu sandbox" for production | Label AA as simulated. Show the NBFC-FIU route as production. |

---

## **11\. Build Checklist (Condensed)**

* \[ \] **Phase 0:** Freeze numbers. Fix the deck. Confirm Bank Rate and tax rate on official sources.  
* \[ \] **Phase 1:** Schemas, seed generator, `demo.db`. Hero cluster has about 1,240 trails.  
* \[ \] **Phase 2:** GSTR-1 and bank CSV parsers. Zero dropped rows on the hero file. Readable errors on bad rows.  
* \[ \] **Phase 3:** Reconciliation engine (exact, TDS, subset-sum, partial, credit notes, fuzzy). Match rate on ground truth shown on Page 11\.  
* \[ \] **Phase 4:** Score and buffer engines. Unit tests pass. Hero score comes from the engine, not a hard-coded value.  
* \[ \] **Phase 5:** Tax engine. Scope rules, year-end test, net benefit. Hero at-risk list matches Section 6C.  
* \[ \] **Phase 6:** Pages 00 to 11 wired to the engine. Works with Wi-Fi off.  
* \[ \] **Phase 7:** Demo data loaded. Reset works. Three clean dry runs under 3 minutes, one with network disabled. Backup video recorded.

---

*End of plan. Next step: Phase 0, freezing the numbers and fixing the deck.*

