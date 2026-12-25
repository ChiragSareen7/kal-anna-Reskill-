# **Kal Aana: Research Guide (Plain Language)**

*As of 24 December 2026\. Written for the team. No legal or finance training needed.*

**How to read this:** Each section starts with a short answer. Numbers have a date and a source. Anything we have not checked is marked **\[CHECK\]**. The last section explains the hard words.

---

## **1\. What Kal Aana Is, in One Paragraph**

Small factories (called MSMEs, or "micro and small enterprises") make parts and sell them to big companies. The big company often pays them 60 to 90 days late. The small factory has to borrow money to pay its own workers and raw material in the meantime.

Kal Aana is a score that tells suppliers and big companies how fast each big company actually pays its suppliers. Today, banks give people a credit score. Nobody gives the big companies a payment score. We want to build that, and we want to sell it to the big companies' finance teams, because the law now makes late payment cost them tax money.

---

## **2\. The Problem, Explained Simply**

### **2.1 Small suppliers wait a long time for money**

* The Economic Survey 2025-26 and a GAME-D\&B study estimate **₹8.1 lakh crore to ₹10.7 lakh crore** is stuck in late payments to small suppliers each year. Roughly 80% of this is owed to micro and small firms. *(Source: deck, citing the Economic Survey and GAME-D\&B. We have not re-checked the exact range.)*  
* A small supplier usually has to pay its workers after 15 days, but the buyer may pay after 84 days on average (the number our demo uses).

### **2.2 Complaints go nowhere, and suppliers are scared to complain**

* The government runs a complaint portal called **MSME Samadhaan**. As of **15 December 2026**, it had **2,56,892 claims filed**, and **84,277 are still pending**. That is about **33%**.  
  * *Note: Our old deck said 34.1% and 87,525. Use the new numbers.*  
* A Parliament answer dated **28 July 2026** says **90,793 cases** worth **₹21,038 crore** were in the adjudication stage.  
* The GAME report says fewer than **1%** of registered MSMEs file a complaint. The reason is fear of losing orders from the big company.  
* The deck says **67% of claims are stuck in Uttar Pradesh**. We have not verified this in our research. **\[CHECK\]** before using it.

### **2.3 The current fixes do not solve it**

* **Courts and Samadhaan** are slow. Filing a complaint can end the business relationship, so most suppliers don't file.  
* **TReDS platforms** let a supplier sell its invoice to a bank at a discount, but only if the big buyer agrees to accept the invoice. Buyers often don't, so small suppliers get little use from them. More on this in Section 4\.  
* **Credit scores** (like CIBIL) check whether a company repays loans to banks. They do not check whether a company pays its suppliers on time.

**Root cause in one line:** Late payment is invisible. Nobody measures it, nobody prices it, and nobody reports it on the buyer's record.

---

## **3\. The Law: What Rules Apply Today**

### **3.1 The 45-day rule (MSMED Act)**

Think of this as the legal deadline for paying small suppliers.

* If there is **no written agreement**, the buyer must pay within **15 days**.  
* If there **is a written agreement**, the buyer can agree on a longer time, but **never more than 45 days**.  
* If the buyer pays late, it must pay **interest**. The interest is compounded monthly at **3 times the RBI Bank Rate**. This applies even if the contract says something else.  
* Medium companies are **not** covered by this rule.

### **3.2 The tax rule (new as of April 2026\)**

This is the part that gives us a sales hook.

* Old rule: Section 43B(h) of the 1961 Income-tax Act. Still applies to years that started before 1 April 2026\.  
* New rule: **Section 37(2)(g) of the Income-tax Act 2025**, from the tax year 2026-27.

**In simple words:** If a big company has not paid its small supplier by the deadline, it cannot claim that unpaid amount as a business expense when calculating its tax. The company has to add it back to its taxable profit and pay more tax **for now**.

**Important nuance:** This is a **delay**, not a permanent loss. The company gets the deduction in the year it finally pays. The real cost to the company is:

* The extra tax paid early (a timing cost).  
* The interest, which is also **not** deductible.

Our old deck said "pays ₹35.5 lakh extra tax" as if it were gone for good. That is wrong. Use "deferred" instead.

### **3.3 The tax form**

From tax year 2026-27, companies report this in a single form called **Form No. 26**. One item on it asks about late MSME payments. This is useful because the company's finance team has to fill it in, so they need the data.

### **3.4 The "who counts as small" question**

* A supplier's size is set by its **Udyam registration** (the government MSME certificate).  
* The size of a company can change over time. The rule uses the size **on the date of the transaction**, not today's size.  
* **Traders** (companies that only buy and sell, without making anything) may not be covered by this tax rule. Lawyers and tax advisers disagree on this. We will mark these as "review" and not decide automatically.

### **3.5 A recent change that matters**

* The **MSMED (Amendment) Act, 2026** has been passed. Parts of it started on **12 October 2026**.  
* **\[CHECK\]** We do not yet know the exact new definitions and thresholds. Read the Act itself before we code the size rules.

### **3.6 Dispute portal**

* The government's online dispute portal (ODR) opened on **27 June 2025**.  
* Delayed-payment cases are filed there from **15 October 2025**.

---

## **4\. How the Market Works Today**

### **4.1 The supplier's problem in numbers (the "bleed")**

A simple example:

* A supplier makes a ₹40 lakh order.  
* It pays GST to the government on the invoice **right away**, even though the buyer hasn't paid yet.  
* It pays workers and raw material on day 15\.  
* The buyer pays on day 84 (the average in our demo).  
* The supplier borrows money from a bank at **14% to 18% a year** to cover the gap.

The deck estimates this costs about **₹1.15 lakh to ₹1.5 lakh per order**. That figure depends on the assumptions, so treat it as an example, not a fact.

**Simple version of the cost:** The supplier borrows ₹34 lakh for about 69 extra days. At 15% a year, that is roughly ₹96,000 in interest. Add other costs and you get the ₹1 lakh+ range.

Many suppliers respond by **raising their prices by 2% to 4%** to cover delays. The cost ends up passed to everyone.

### **4.2 The main ways money moves today**

| Option | Who uses it | How it works | Problem |
| ----- | ----- | ----- | ----- |
| Wait and borrow from a bank | Most small suppliers | Take a working-capital loan | Costs 14% to 18% a year |
| TReDS platforms | Suppliers with buyers who agree | Sell the invoice to a bank at a discount | Buyer must accept. Many don't. |
| Supply-chain finance (run by the big company) | Suppliers of large anchor companies | The big company's system offers early payment | The big company controls the data. No independent check. |
| Export financing (e.g., Drip Capital) | Exporters | Finances the export invoice | Not for domestic buyers |
| Credit bureaus (CIBIL, CRIF, Experian) | Banks | Score borrowers' loan repayments | Do not score how companies pay suppliers |
| Business software (Tally, Zoho Books, Vyapar, Khatabook) | Small businesses | Keeps their own books | Doesn't compare buyers against each other |

### **4.3 TReDS in more detail**

TReDS stands for a platform where invoices can be financed. There are **five RBI-approved platforms** in India: RXIL, M1xchange, Invoicemart, C2treds and DTX (KredX).

Key facts (fiscal year 2025-26, from RBI and SIDBI data):

* About **81.69 lakh invoices** worth about **₹3,47,163 crore** were financed. Up from ₹2,33,711 crore the year before.  
* The Government says **companies with ₹250 crore or more turnover must join**, and **public sector companies must settle through TReDS from 30 June 2026**.

**Why it's not enough:** More sellers have joined, but the amount per seller is falling. One blog estimated it dropped from about ₹17 lakh a month to about ₹12 lakh a month between January and August 2026\. That source is not rated, so treat it as a trend, not a fact. **\[CHECK\]**

**Our angle:** We don't need to compete with TReDS. A supplier can check the buyer's payment score first. If the buyer is a slow payer, the supplier asks the buyer to use TReDS, or adds the buffer to its price.

### **4.4 Global examples (from general knowledge, not checked in detail)**

* **Dun & Bradstreet** has a payment score (called PAYDEX) that rates companies from 1 to 100, based on how quickly they pay suppliers.  
* **Cortera** collects payment data from suppliers' records. This is the closest model to our idea.  
* In the UK, companies must publish how long they take to pay suppliers. This shows that public payment reporting can work.

### **4.5 What big companies are doing right now**

This matters because it changes our data.

* Some buyers are **moving orders from small suppliers to medium companies or traders**, which are outside the 45-day rule.  
* Some buyers ask small suppliers to **sign letters saying they are "not MSME"**, accept longer credit, or give up interest.  
* There are reports of pressure on suppliers to **give up their Udyam registration**.

**What this means for us:** We must track each supplier's size **on the date of each transaction**. If we only check today's status, a buyer can hide late payments by pushing a supplier to change its status. Detecting these changes is one of our strongest points.

---

## **5\. Our Idea, Explained Simply**

### **5.1 What we are building**

A system with two sides, sharing the same data:

1. **For suppliers (free):**  
   * Upload your invoices (GST data) and your bank statement.  
   * We match each payment to its invoice.  
   * We show you how long each big buyer really takes to pay you.  
   * Before you accept an order, you can check that buyer's score.  
   * We suggest a small price increase (a "buffer") to cover the expected delay.  
2. **For big companies' finance teams (paid):**  
   * We show how much tax risk they have from late payments, before the 31 March deadline.  
   * We show which invoices are about to breach the deadline.  
   * We let them pay those invoices early through a partner lender, so the tax deduction is kept.  
   * We show the honest result: the early payment has a cost too, and sometimes it may not be worth it.

### **5.2 How the system works, step by step**

1. Supplier gives permission to read its bank data and GST invoices.  
2. We read the invoices. Each invoice has the buyer's GST number.  
3. We read the bank payments. Each payment has a reference number (UTR).  
4. We match payments to invoices. Exact matches are most reliable. Batch payments and short payments (after tax deduction) are harder, so we give each match a confidence level.  
5. For each matched invoice, we measure: how many days from invoice to payment?  
6. We combine all the suppliers' data for a buyer into one score from 300 to 900\.  
7. We only show a number once we have enough data (at least 5 suppliers and 30 invoices). Below that, we show "provisional."  
8. We use the same data to show the buyer's finance team their tax risk.

### **5.3 How we make money (our plan, not yet tested)**

* **Big companies:** Monthly subscription, about ₹25,000 to ₹1.5 lakh a month, for the tax-risk dashboard and alerts.  
* **Lenders (banks and NBFCs):** A fee of about 0.5% to 1% for each invoice they finance, because the data helps them judge risk.  
* **Suppliers:** Free. They are the source of the data, so they must get value for free.

### **5.4 Why it's a good idea (in plain words)**

* It turns a hidden problem into a visible score.  
* It gives suppliers a way to protect their margin.  
* It gives the buyer's finance team a reason to act, because the tax law makes late payment costly.  
* It grows stronger as more suppliers join, because each supplier adds data about each buyer.

### **5.5 Why it's hard**

* **Data access:** Reading bank data is regulated. We cannot read it directly as a startup. The plan is to work through a licensed partner, and use uploaded files for the MVP.  
* **Buyers may push back.** They may hide behind size changes or pressure suppliers.  
* **Legal risk:** A public score on a named company can lead to a lawsuit if it's wrong or unfair. We reduce this risk by keeping the score private to suppliers, using factual numbers, and giving buyers a way to respond.  
* **Cold start:** When we have few suppliers for a buyer, the score is unreliable. We show a provisional band instead.

---

## **6\. Data Protection (Privacy Law)**

* The **Digital Personal Data Protection (DPDP) Rules, 2025** were notified in November 2025, with a phased timeline.  
* Consent managers must register from about **November 2026**. Full duties for companies handling personal data apply from about **May 2027**.  
* In simple words: we must ask for clear, separate permission before using a person's data, and say exactly what we use it for.  
* Company GST numbers are generally not personal data. But the names of owners and partners of small firms are personal data.  
* **\[CHECK\]** Whether a payment score for a company that has never borrowed counts as "credit information" under the Credit Information Companies Act is not resolved. Get a lawyer's opinion before going live.  
* **\[CHECK\]** Some supplier contracts may stop them from sharing payment data. Read the terms before we rely on this.

*This is research, not legal advice.*

---

## **7\. What We Know, What We Don't, and What to Check**

### **7.1 Things we are confident about (from official sources)**

* The 15-day and 45-day rules, and the 3× interest rule (MSMED Act).  
* The new tax section (37(2)(g)) from April 2026\.  
* The number of TReDS platforms (five) and the financed volume for FY 2025-26.  
* The Samadhaan figures as of 15 December 2026\.  
* The Form 26 change for 2026-27.

### **7.2 Things to check before we use them**

| \# | Item | Why it matters | How to check |
| ----- | ----- | ----- | ----- |
| 1 | Current RBI Bank Rate (we used 6.25%, effective 4 Dec 2026\) | Drives the interest figure | rbi.org.in |
| 2 | Exact text of the MSMED (Amendment) Act 2026 | Size and scope rules may change | Read the Act or the gazette notification |
| 3 | Whether trader suppliers are covered by the tax rule | Affects which invoices we flag | Tax adviser or chartered accountant |
| 4 | "67% stuck in UP" claim | In our deck, not in our research | Check Samadhaan state-wise data |
| 5 | Current status of OCEN (open credit enablement network) | Possible integration partner | Check official sources |
| 6 | Whether the Credit Information Companies Act applies to our score | Legal risk | Lawyer |
| 7 | Sandbox links for Finvu and OneMoney (bank data providers) | Future integration | Official developer sites |
| 8 | Monthly volume per TReDS seller trend | Our competitive argument | RBI and SIDBI monthly data |
| 9 | Whether suppliers' contracts allow data sharing | Legal and trust risk | Sample contracts |

### **7.3 Corrections to the old deck**

* Use the new Samadhaan figures (84,277 pending, about 33%), not 34.1% and 87,525.  
* Say "Section 37(2)(g) from April 2026" and "43B(h) for earlier years."  
* Say "deferred," not "lost," when talking about the tax.  
* The 2.85% buffer is an example using a 15-day baseline. With a 45-day written contract, it is about 1.6%.  
* The deck uses ₹35.5 lakh in one place and "saves ₹32 lakh+" in another. Use one number.  
* Don't describe production bank access as if we already have it.

---

## **8\. Key Numbers Cheat-Sheet**

| Number | What it means | Source and date |
| ----- | ----- | ----- |
| ₹8.1 to 10.7 lakh crore | Money stuck in late MSME payments each year | Economic Survey 2025-26 and GAME-D\&B (per deck, not re-checked) |
| 2,56,892 | Claims filed on MSME Samadhaan | PIB, 15 Dec 2026 |
| 84,277 | Claims still pending (about 33%) | PIB, 15 Dec 2026 |
| 90,793 cases, ₹21,038 cr | In adjudication | Parliament answer, 28 Jul 2026 |
| Under 1% | Suppliers who file complaints | GAME report (per deck) |
| 15 / 45 days | Legal payment deadline (no contract / written contract) | MSMED Act, Section 15 |
| 3× Bank Rate | Interest on late payments, compounded monthly | MSMED Act, Section 16 |
| 18.75% a year | Interest if Bank Rate is 6.25% | Calculated. **\[CHECK\]** the Bank Rate. |
| Section 37(2)(g) | New tax rule from 2026-27 | Income-tax Act 2025 |
| Form 26 | Tax audit form from 2026-27 | Income-tax Rules 2026 |
| 81.69 lakh invoices, ₹3,47,163 cr | TReDS financed in FY 2025-26 | RBI and SIDBI data (per research) |
| ₹250 crore | Turnover above which companies must join TReDS | Government notification, 7 Nov 2024 |
| 30 June 2026 | Public sector companies must use TReDS | Ministry directive |
| 27 June 2025 | Dispute portal (ODR) launched | Government |
| 1.6% vs 2.85% | Buffer with 45-day contract vs 15-day baseline | Our calculation |

---

## **9\. Worked Example, Start to Finish**

**Scenario:** Shree Precision Auto (a micro supplier in Greater Noida) sells ₹42 lakh of parts to Apex Auto OEM (fictional buyer). The contract says 45 days.

1. **Day 0:** Invoice raised. GST is due to the government.  
2. **Day 15:** Supplier pays workers and raw material. The supplier borrows money.  
3. **Day 41:** Invoice has been unpaid for 41 days. Four days left before the 45-day deadline.  
4. **Day 45:** Deadline passes. Interest starts to build at 3× the Bank Rate.  
5. **31 March:** If the invoice is still unpaid and the deadline has passed, the buyer cannot claim it as a tax expense. The buyer's finance team sees this risk on our dashboard.  
6. **Options for the buyer:**  
   * Pay now: no tax deferral, no extra interest.  
   * Pay through a partner lender early: the buyer pays on time, and the tax deduction is kept.  
   * Do nothing: tax is deferred, interest keeps building, and the supplier's score falls.  
7. **Supplier's side:** The supplier sees the buyer's score (for example, 482 out of 900). The supplier adds a small buffer to its next quote, or asks for TReDS or escrow.

**Simple takeaway:** Both sides lose when payment is late. Kal Aana makes the delay visible, so both sides can make a better choice.

---

## **10\. Glossary (Simple Words)**

| Word | Simple meaning |
| ----- | ----- |
| **MSME** | A micro, small or medium business. Our focus is micro and small. |
| **Udyam registration** | The government MSME certificate that says what size a business is |
| **GST** | Goods and Services Tax. A tax charged on invoices. The seller pays it to the government, even before the buyer pays. |
| **GSTIN** | A 15-character GST number for a business. Each business has one. |
| **GSTR-1** | The monthly GST return listing all sales invoices |
| **Invoice** | A bill for goods or services |
| **Bank statement** | A list of all money in and out of a bank account |
| **UTR** | A unique reference number for each bank transfer. It lets us match a payment to an invoice. |
| **NEFT, RTGS, IMPS** | Three types of bank transfer. NEFT and RTGS are slower and bigger. IMPS is instant. |
| **TDS** | Tax Deducted at Source. The buyer keeps a small percentage (for example 2%) when it pays, and gives it to the government. So the amount received is a bit less than the invoice. |
| **Credit note** | A document that reduces an earlier invoice (for returns or corrections) |
| **Batch payment** | One bank transfer that pays several invoices at once |
| **Payment score (ours)** | A number from 300 to 900 showing how fast a buyer pays its suppliers |
| **Buffer** | A small percentage added to a price to cover the cost of waiting for payment |
| **Working capital** | Money a business needs day to day, to pay workers and buy materials |
| **Bank Rate** | The main interest rate set by the Reserve Bank of India (RBI). Many loan and penalty rates are based on it. |
| **Account Aggregator (AA)** | A regulated system that lets you share bank data with another company, with your permission |
| **NBFC** | Non-Bank Finance Company. A regulated lender that is not a bank. |
| **TReDS** | Trade Receivables Discounting System. A government-approved platform where suppliers sell invoices to banks. |
| **Supply-chain finance** | Early payment programmes run by big companies for their suppliers |
| **Samadhaan** | The government portal where MSMEs file complaints about late payment |
| **Form 26** | The new tax audit form (from 2026-27) |
| **Section 37(2)(g)** | The new tax rule for late MSME payments (from 2026-27) |
| **Section 43B(h)** | The old version of the same tax rule (used until 2025-26) |
| **Disallowed** | Not allowed as a tax deduction this year |
| **Deferred** | Postponed. The deduction comes later, when payment is made. |
| **DPDP Act** | Digital Personal Data Protection Act. India's privacy law. |
| **Defamation** | Publishing something false or unfair that harms a company's reputation |
| **Cold start** | The problem of having too little data to give a reliable score |
| **Minimum-N** | The smallest amount of data we need before showing a number (5 suppliers and 30 invoices in our plan) |
| **Provisional** | A temporary score that is not yet reliable |

---

*End of research guide. Update this file when any \[CHECK\] item is verified.*

