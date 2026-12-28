"""Builds demo.db from scratch: generates the fictional hero seed data
(deterministically, same RNG seed every run) into data/seed/*.json and
data/seed/bank_hero.csv, then loads it all into a fresh SQLite demo.db.

The CLI entry point is scripts/seed_demo.py; the FastAPI /api/demo/reset
endpoint calls generate_fixtures()/load_into_db() directly.
"""

from __future__ import annotations

import csv
import json
import random
import sys
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from pathlib import Path

from sqlalchemy.orm import Session

from app.config import get_config
from app.db.models import (
    Base,
    BuyerRow,
    ComplianceItemRow,
    CreditNoteRow,
    DemoStateRow,
    DisputeEventRow,
    DisputeRow,
    InvoiceRow,
    SupplierRow,
    UdyamRecordRow,
)
from app.db.session import DB_PATH, make_engine

REPO_ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO_ROOT / "scripts"))

from gen_gstin_checksum import generate_gstin  # noqa: E402

SEED_DIR = REPO_ROOT / "data" / "seed"
RNG_SEED = 42

BUYER_GSTIN = "09AABCA4821F1Z0"  # plan's documented 5 is an invalid check digit; see docs/BUILD_NOTES.md
BUYER_NAME = "Apex Auto OEM Ltd"

HISTORY_START = date(2025, 4, 1)


@dataclass
class SupplierSpec:
    key: str
    name: str
    udyam_type: str
    activity: str
    agreed_days: int
    written_contract: bool
    role: str
    initially_visible: bool
    paid_invoice_count: int
    delay_profile: str  # "prompt" | "typical" | "slow"


SUPPLIERS: list[SupplierSpec] = [
    SupplierSpec("shree_precision", "Shree Precision Auto", "MICRO", "MANUFACTURING", 45, True, "hero_at_risk", True, 95, "typical"),
    SupplierSpec("noida_gears", "Noida Gears & Forgings", "SMALL", "MANUFACTURING", 45, True, "hero_at_risk", True, 110, "typical"),
    SupplierSpec("kaveri_fasteners", "Kaveri Fasteners", "MICRO", "MANUFACTURING", 45, True, "hero_at_risk", True, 90, "slow"),
    SupplierSpec("ecotech_stamping", "Ecotech Stamping Works", "MICRO", "MANUFACTURING", 45, True, "standard", False, 85, "typical"),
    SupplierSpec("phase_ii_die", "Phase-II Die Casters", "SMALL", "MANUFACTURING", 45, True, "standard", False, 100, "slow"),
    SupplierSpec("sector62_wire", "Sector-62 Wire Harness Co", "MICRO", "MANUFACTURING", 30, True, "short_terms", False, 70, "prompt"),
    SupplierSpec("dadri_rubber", "Dadri Rubber Components", "MICRO", "MANUFACTURING", 45, True, "standard", False, 80, "typical"),
    SupplierSpec("surajpur_machining", "Surajpur Machining Hub", "SMALL", "MANUFACTURING", 45, True, "standard", False, 95, "slow"),
    SupplierSpec("hindon_logistics", "Hindon Logistics Services", "MICRO", "SERVICES", 45, True, "services", False, 60, "prompt"),
    SupplierSpec("greater_noida_tooling", "Greater Noida Tooling Tech", "MICRO", "MANUFACTURING", 15, False, "no_contract", False, 55, "typical"),
    SupplierSpec("trader_bros", "Trader Bros Hardware", "MICRO", "TRADING", 45, True, "review_flag", False, 90, "slow"),
    SupplierSpec("vardhman_medium", "Vardhman Medium Forge", "MEDIUM", "MANUFACTURING", 45, True, "excluded", False, 120, "typical"),
    SupplierSpec("gagan_auto", "Gagan Auto Electricals", "MICRO", "MANUFACTURING", 45, True, "standard", False, 88, "typical"),
    SupplierSpec("yamuna_castings", "Yamuna Expressway Castings", "SMALL", "MANUFACTURING", 45, True, "standard", False, 88, "prompt"),
]

# Delay profiles are a two-cluster mixture: `prompt_share` of invoices land
# in a fast cluster (mostly within the 45-day legal window), the rest in a
# slow cluster. Calibrated against compute_score so the hero buyer lands
# close to the plan's narrative (PROVISIONAL 540 -> ESTABLISHED ~480s).
DELAY_PROFILES = {
    "prompt": {"prompt_share": 0.55, "fast_mean": 32, "fast_sd": 7, "slow_mean": 70, "slow_sd": 12},
    "typical": {"prompt_share": 0.18, "fast_mean": 34, "fast_sd": 7, "slow_mean": 90, "slow_sd": 14},
    "moderate": {"prompt_share": 0.38, "fast_mean": 33, "fast_sd": 7, "slow_mean": 85, "slow_sd": 13},
    "slow": {"prompt_share": 0.08, "fast_mean": 36, "fast_sd": 6, "slow_mean": 100, "slow_sd": 16},
}

# The three named hero at-risk invoices (plan Section 6C). Dates are
# back-calculated from demo_as_of_date so elapsed-since-acceptance equals
# the plan's "Day 41/39/43" narrative exactly (see docs/BUILD_NOTES.md #12).
NAMED_AT_RISK = [
    {"invoice_no": "APX/25-26/0412", "supplier": "shree_precision", "amount": 42_00_000.0, "elapsed": 41},
    {"invoice_no": "APX/25-26/0398", "supplier": "noida_gears", "amount": 58_50_000.0, "elapsed": 39},
    {"invoice_no": "APX/25-26/0421", "supplier": "kaveri_fasteners", "amount": 41_50_000.0, "elapsed": 43},
]

# One extra at-risk invoice per remaining supplier, to make the "14 invoices"
# headline true without hand-fixing the total (plan Section 6C note / 7C).
EXTRA_AT_RISK_SUPPLIERS = [
    "ecotech_stamping", "phase_ii_die", "sector62_wire", "dadri_rubber",
    "surajpur_machining", "hindon_logistics", "greater_noida_tooling",
    "trader_bros", "vardhman_medium", "gagan_auto", "yamuna_castings",
]


def draw_days_to_pay(rng: random.Random, profile: dict) -> float:
    if rng.random() < profile["prompt_share"]:
        days = rng.gauss(profile["fast_mean"], profile["fast_sd"])
    else:
        days = rng.gauss(profile["slow_mean"], profile["slow_sd"])
    return max(5.0, round(days))


def build_suppliers() -> dict[str, dict]:
    suppliers: dict[str, dict] = {}
    for spec in SUPPLIERS:
        gstin = generate_gstin(spec.name)
        suppliers[spec.key] = {
            "supplier_id": spec.key,
            "gstin": gstin,
            "name": spec.name,
            "udyam_type": spec.udyam_type,
            "activity": spec.activity,
            "agreed_days": spec.agreed_days,
            "written_contract": spec.written_contract,
            "role": spec.role,
            "initially_visible": spec.initially_visible,
            "spec": spec,
        }
    return suppliers


def build_udyam_cache(suppliers: dict[str, dict]) -> list[dict]:
    records: list[dict] = []

    def add(gstin: str, enterprise_type: str, activity: str, nic: str, year: int, vf: date, vt: date | None, surrendered: bool = False) -> None:
        records.append(
            {
                "gstin": gstin,
                "enterprise_type": enterprise_type,
                "activity": activity,
                "nic_2digit": nic,
                "classification_year": year,
                "valid_from": vf.isoformat(),
                "valid_to": vt.isoformat() if vt else None,
                "surrendered": surrendered,
            }
        )

    for key, s in suppliers.items():
        gstin = s["gstin"]
        nic = "29" if s["activity"] == "MANUFACTURING" else ("45" if s["activity"] == "TRADING" else "52")

        if key == "surajpur_machining":
            add(gstin, "SMALL", "MANUFACTURING", nic, 2025, HISTORY_START, date(2026, 3, 31))
            add(gstin, "SMALL", "MANUFACTURING", nic, 2026, date(2026, 4, 1), date(2026, 8, 31))
            add(gstin, "MEDIUM", "MANUFACTURING", nic, 2026, date(2026, 9, 1), None)
        elif key == "greater_noida_tooling":
            add(gstin, "MICRO", "MANUFACTURING", nic, 2025, HISTORY_START, date(2026, 3, 31))
            add(gstin, "MICRO", "MANUFACTURING", nic, 2026, date(2026, 4, 1), date(2026, 10, 31), surrendered=True)
        elif key == "trader_bros":
            add(gstin, "MICRO", "TRADING", nic, 2025, HISTORY_START, date(2026, 3, 31))
            add(gstin, "MICRO", "TRADING", nic, 2026, date(2026, 4, 1), None)
        elif key == "vardhman_medium":
            add(gstin, "MEDIUM", "MANUFACTURING", nic, 2026, HISTORY_START, None)
        else:
            add(gstin, s["udyam_type"], s["activity"], nic, 2025, HISTORY_START, date(2026, 3, 31))
            add(gstin, s["udyam_type"], s["activity"], nic, 2026, date(2026, 4, 1), None)

    return records


def build_invoices(suppliers: dict[str, dict], as_of: date) -> tuple[list[dict], list[dict]]:
    """Returns (historical_invoices, at_risk_invoices)."""
    rng = random.Random(RNG_SEED)
    history: list[dict] = []
    window_days = (date(2026, 11, 1) - HISTORY_START).days  # historical invoices stop before the Nov/Dec at-risk window

    for key, s in suppliers.items():
        spec: SupplierSpec = s["spec"]
        profile = DELAY_PROFILES[spec.delay_profile]
        for i in range(spec.paid_invoice_count):
            offset = rng.randint(0, window_days)
            invoice_date = HISTORY_START + timedelta(days=offset)
            days_to_pay = draw_days_to_pay(rng, profile)
            paid_date = invoice_date + timedelta(days=days_to_pay)
            # Deliberate worsening trend in the most recent 90 days before
            # as_of (plan Section 6I: "trend_90d_days": +9, worsening).
            if paid_date >= as_of - timedelta(days=90):
                days_to_pay += max(0.0, rng.gauss(12, 4))
                paid_date = invoice_date + timedelta(days=days_to_pay)
            if paid_date > as_of:
                paid_date = as_of - timedelta(days=rng.randint(1, 30))
                days_to_pay = (paid_date - invoice_date).days
            value = round(rng.uniform(3_00_000, 35_00_000), 2)
            history.append(
                {
                    "invoice_no": f"{key.upper()[:4]}/25-26/H{i:04d}",
                    "supplier": key,
                    "invoice_date": invoice_date.isoformat(),
                    "acceptance_date": invoice_date.isoformat(),
                    "value": value,
                    "paid_date": paid_date.isoformat(),
                    "days_to_pay": days_to_pay,
                }
            )

    at_risk: list[dict] = []
    for row in NAMED_AT_RISK:
        acceptance_date = as_of - timedelta(days=row["elapsed"])
        at_risk.append(
            {
                "invoice_no": row["invoice_no"],
                "supplier": row["supplier"],
                "invoice_date": acceptance_date.isoformat(),
                "acceptance_date": acceptance_date.isoformat(),
                "value": row["amount"],
            }
        )

    rng2 = random.Random(RNG_SEED + 1)
    # Deliberately includes a very-low-elapsed case (3 days): not yet due,
    # so the early-pay simulator's financing cost outweighs the small
    # avoided interest and the net benefit comes out negative - plan
    # Section 7D requires that the UI can show this honestly.
    elapsed_days_by_index = [18, 25, 33, 38, 44, 50, 58, 65, 70, 22, 3]
    for idx, key in enumerate(EXTRA_AT_RISK_SUPPLIERS):
        elapsed = elapsed_days_by_index[idx]
        acceptance_date = as_of - timedelta(days=elapsed)
        value = round(rng2.uniform(8_00_000, 30_00_000), 2)
        at_risk.append(
            {
                "invoice_no": f"APX/25-26/X{idx:03d}",
                "supplier": key,
                "invoice_date": acceptance_date.isoformat(),
                "acceptance_date": acceptance_date.isoformat(),
                "value": value,
            }
        )

    return history, at_risk


@dataclass
class BuyerSpec:
    """A second (or third) fictional buyer, for the multi-buyer Supplier
    Control Center. Unlike Apex, these don't participate in the
    PROVISIONAL->ESTABLISHED live-upload narrative - all their suppliers'
    trails are visible from the start, so their scores are just genuinely
    computed, different-flavoured comparison points."""

    key: str
    name: str
    location: str
    sector: str
    supplier_keys: list[str]
    delay_profile: str
    paid_invoice_count_per_supplier: int
    at_risk_count: int


EXTRA_BUYERS: list[BuyerSpec] = [
    BuyerSpec(
        key="varun_precision",
        name="Varun Precision Industries Ltd",
        location="Chakan, Pune, MH",
        sector="Industrial Equipment (anchor)",
        supplier_keys=["shree_precision", "ecotech_stamping", "sector62_wire", "hindon_logistics", "gagan_auto"],
        delay_profile="prompt",
        paid_invoice_count_per_supplier=40,
        at_risk_count=2,
    ),
    BuyerSpec(
        key="northstar_engineering",
        name="NorthStar Engineering Pvt Ltd",
        location="Bhosari, Pune, MH",
        sector="Industrial Equipment (anchor)",
        supplier_keys=["noida_gears", "phase_ii_die", "dadri_rubber", "surajpur_machining", "yamuna_castings"],
        delay_profile="moderate",
        paid_invoice_count_per_supplier=40,
        at_risk_count=2,
    ),
]


def build_extra_buyers(suppliers: dict[str, dict], as_of: date) -> list[dict]:
    """Returns one dict per extra buyer: {gstin, name, location, sector,
    history: [...], at_risk: [...]} - same row shapes as Apex's, but in
    their own invoice-number namespace so nothing collides."""
    rng = random.Random(RNG_SEED + 100)
    window_days = (date(2026, 11, 1) - HISTORY_START).days
    out: list[dict] = []

    for spec in EXTRA_BUYERS:
        gstin = generate_gstin(spec.name)
        profile = DELAY_PROFILES[spec.delay_profile]
        history: list[dict] = []
        at_risk: list[dict] = []
        prefix = spec.key[:3].upper()

        for supplier_key in spec.supplier_keys:
            for i in range(spec.paid_invoice_count_per_supplier):
                offset = rng.randint(0, window_days)
                invoice_date = HISTORY_START + timedelta(days=offset)
                days_to_pay = draw_days_to_pay(rng, profile)
                paid_date = invoice_date + timedelta(days=days_to_pay)
                if paid_date > as_of:
                    paid_date = as_of - timedelta(days=rng.randint(1, 30))
                    days_to_pay = (paid_date - invoice_date).days
                value = round(rng.uniform(3_00_000, 25_00_000), 2)
                history.append(
                    {
                        "invoice_no": f"{prefix}/{supplier_key.upper()[:4]}/H{i:04d}",
                        "supplier": supplier_key,
                        "invoice_date": invoice_date.isoformat(),
                        "acceptance_date": invoice_date.isoformat(),
                        "value": value,
                        "paid_date": paid_date.isoformat(),
                        "days_to_pay": days_to_pay,
                    }
                )

            for j in range(spec.at_risk_count):
                elapsed = rng.choice([10, 20, 30, 38])
                acceptance_date = as_of - timedelta(days=elapsed)
                value = round(rng.uniform(5_00_000, 20_00_000), 2)
                at_risk.append(
                    {
                        "invoice_no": f"{prefix}/{supplier_key.upper()[:4]}/X{j:03d}",
                        "supplier": supplier_key,
                        "invoice_date": acceptance_date.isoformat(),
                        "acceptance_date": acceptance_date.isoformat(),
                        "value": value,
                    }
                )

        out.append(
            {
                "gstin": gstin,
                "name": spec.name,
                "location": spec.location,
                "sector": spec.sector,
                "history": history,
                "at_risk": at_risk,
            }
        )

    return out


DEDUCTION_RNG_SEED = RNG_SEED + 777


def assign_deduction_scenarios(
    history: list[dict],
    gstin_by_key: dict[str, str],
    buyer_gstin: str,
    seed: int,
) -> tuple[list[dict], list[dict]]:
    """Post-processes a buyer's already-built historical PAID invoice list
    (Phase 2, Round 1), assigning a small deterministic subset of invoices a
    bank-credit shortfall scenario - a TDS deduction, a credit note, a
    narrated deduction, or a genuinely unexplained gap - so the Deduction
    Tracker has real, non-empty data for every supplier/buyer without
    requiring a live upload first.

    Runs on its own independent random.Random(seed) instance, called only
    AFTER `history` already has its invoice_no/value/paid_date/days_to_pay
    set - it never shares or perturbs build_invoices()'/build_extra_buyers()'
    own rng sequences. `value`, `status` and `paid_date` are left completely
    untouched, so every existing total (total_paid_amount, scoring trails,
    the "N buyers" counts) keeps reading exactly what it read before - this
    only adds the new, additive `credited_amount`/`tds_pct_applied`/
    `deduction_narration` keys that nothing else currently reads.

    Returns (history, new_credit_notes) - new_credit_notes are plain dicts
    in the same shape build_hero_upload()'s hero_credit_notes already use.
    """
    rng = random.Random(seed)
    credit_notes: list[dict] = []
    cn_counter = 0
    deduction_reasons = [
        "NEFT/SHORT PAYMENT - QUALITY REJECTION",
        "NEFT/PENALTY FOR LATE DELIVERY (LD)",
        "NEFT/DEBIT NOTE RAISED BY BUYER - RECOVERY",
    ]

    for row in history:
        draw = rng.random()
        if draw < 0.05:
            rate = rng.choice([0.01, 0.02, 0.10])
            row["tds_pct_applied"] = rate
            row["credited_amount"] = round(row["value"] * (1 - rate), 2)
        elif draw < 0.08:
            cn_counter += 1
            note_value = round(row["value"] * rng.uniform(0.03, 0.08), 2)
            row["credited_amount"] = round(row["value"] - note_value, 2)
            credit_notes.append(
                {
                    "credit_note_no": f"CN/HIST/{buyer_gstin[-4:]}/{gstin_by_key[row['supplier']][-6:]}/{cn_counter:03d}",
                    "against_invoice_no": row["invoice_no"],
                    "buyer_gstin": buyer_gstin,
                    "supplier_gstin": gstin_by_key[row["supplier"]],
                    "note_date": row["paid_date"],
                    "value": note_value,
                }
            )
        elif draw < 0.10:
            narration = rng.choice(deduction_reasons)
            amount = round(row["value"] * rng.uniform(0.01, 0.03), 2)
            row["credited_amount"] = round(row["value"] - amount, 2)
            row["deduction_narration"] = narration
        elif draw < 0.11:
            amount = round(row["value"] * rng.uniform(0.01, 0.02), 2)
            row["credited_amount"] = round(row["value"] - amount, 2)
            # No tds_pct_applied, no credit note, no narration set - this
            # is the deliberately-unexplained case.

    return history, credit_notes


def build_hero_upload(suppliers: dict[str, dict], as_of: date) -> tuple[list[dict], list[dict], list[dict], list[dict]]:
    """The live-demo upload batch: a bundle of per-supplier GSTR-1 filings
    and a 14-row bank CSV exercising every reconciliation test case from
    plan Section 6E, plus the December invoices they pay off and one credit
    note. Built programmatically (invoice value -> derived credit amount)
    rather than hand-typed, so every row is arithmetically guaranteed to
    match - see docs/BUILD_NOTES.md.

    Returns (gstr1_bundle, bank_rows, hero_invoices, credit_notes).
    """
    dec = date(2026, 12, 1)
    invoices: list[dict] = []
    raw_rows: list[tuple[date, str, float]] = []
    credit_notes: list[dict] = []
    _seq = [0]

    def add_invoice(no: str, supplier: str, value: float, days_ago: int) -> dict:
        row = {"invoice_no": no, "supplier": supplier, "invoice_date": (dec - timedelta(days=days_ago)).isoformat(), "value": value}
        invoices.append(row)
        return row

    def _next_utr(mode: str) -> str:
        _seq[0] += 1
        if mode == "NEFT":
            return f"HDFC{_seq[0]:012d}"  # 4 + 12 = 16 chars
        if mode == "RTGS":
            return f"HDFCR{_seq[0]:017d}"  # 5 + 17 = 22 chars
        return f"{600000000000 + _seq[0]:012d}"  # 12 digits

    def add_bank_row(mode: str, day: date, rest: str, credit: float) -> None:
        narration = f"{mode}/{_next_utr(mode)}/{rest}"
        raw_rows.append((day, narration, round(credit, 2)))

    # 1-2: exact reference match (confidence 1.0)
    add_invoice("APX/25-26/0301", "shree_precision", 40_00_000.0, 10)
    add_bank_row("NEFT", date(2026, 11, 29), "APEX AUTO OEM LTD/APX/25-26/0301", 40_00_000.0)

    add_invoice("APX/25-26/0377", "noida_gears", 21_00_000.0, 8)
    add_bank_row("RTGS", date(2026, 12, 1), "APEX AUTO OEM LTD/APX/25-26/0377", 21_00_000.0)

    # 3-4: TDS short payment at 2% (confidence 0.9), no reference, name-only
    kaveri_inv = add_invoice("APX/25-26/0296", "kaveri_fasteners", 30_10_000.0, 20)
    add_bank_row("NEFT", date(2026, 12, 2), "KAVERI FASTENERS PYMT", round(kaveri_inv["value"] * 0.98, 2))

    surajpur_inv = add_invoice("APX/25-26/0420", "surajpur_machining", 28_50_000.0, 13)
    add_bank_row("NEFT", date(2026, 12, 12), "APEX AUTO OEM/SURAJPUR MACHINING PYMT", round(surajpur_inv["value"] * 0.98, 2))

    # 5: batch payment covering 5 invoices by tail-number range (confidence 0.7)
    batch_values = [24_00_000.0, 26_00_000.0, 25_00_000.0, 23_00_000.0, 24_00_000.0]
    batch_invoices = [
        add_invoice(f"APX/25-26/040{n}", "ecotech_stamping", value, 15) for n, value in enumerate(batch_values, start=4)
    ]
    add_bank_row("IMPS", date(2026, 12, 3), "APEX AUTO OEM/INV 0404-0408 BATCH", sum(i["value"] for i in batch_invoices))

    # 6: exact reference, different separator style
    add_invoice("APX/25-26/0355", "dadri_rubber", 26_80_000.0, 12)
    add_bank_row("NEFT", date(2026, 12, 4), "APEX AUTO OEM LTD/APX 0355", 26_80_000.0)

    # 7-8: full amount, no reference - disambiguated by fuzzy counterparty name
    shree_second_inv = add_invoice("APX/25-26/0302", "shree_precision", 37_80_000.0, 9)
    add_bank_row("RTGS", date(2026, 12, 5), "APEX AUTO OEM/SHREE PRECISION", shree_second_inv["value"])

    noida_second_inv = add_invoice("APX/25-26/0399", "noida_gears", 41_75_000.0, 7)
    add_bank_row("NEFT", date(2026, 12, 8), "APEX AUTO OEM LTD/NOIDA GEARS FORGINGS PART PAY", noida_second_inv["value"])

    # 9: partial payment - credit is less than the invoice, name hint only, no ref
    phase_ii_inv = add_invoice("APX/25-26/0311", "phase_ii_die", 19_00_000.0, 9)
    add_bank_row("IMPS", date(2026, 12, 10), "APEX AUTO OEM/PHASE II DIE CASTERS PART PAY", round(phase_ii_inv["value"] * 0.5, 2))

    # 10: exact reference, space-separated invoice tail
    # (0389, not 0398 - that number is reserved for the named at-risk invoice)
    noida_third_inv = add_invoice("APX/25-26/0389", "noida_gears", 55_80_000.0, 18)
    add_bank_row("NEFT", date(2026, 12, 11), "APEX AUTO OEM LTD/APX 0389", noida_third_inv["value"])

    # 11: credit-note netting - invoice value less a credit note, paid in full with a reference (confidence 0.9)
    kaveri_second_inv = add_invoice("APX/25-26/0431", "kaveri_fasteners", 39_85_000.0, 11)
    credit_notes.append(
        {
            "credit_note_no": "CN/25-26/0001",
            "against_invoice_no": kaveri_second_inv["invoice_no"],
            "supplier": "kaveri_fasteners",
            "note_date": (dec - timedelta(days=10)).isoformat(),
            "value": 1_85_000.0,
        }
    )
    add_bank_row("RTGS", date(2026, 12, 15), "APEX AUTO OEM LTD/APX/25-26/0431", kaveri_second_inv["value"] - 1_85_000.0)

    # 12: exact reference, dash separator
    add_invoice("APX/25-26/0440", "gagan_auto", 11_80_000.0, 10)
    add_bank_row("NEFT", date(2026, 12, 16), "APEX AUTO OEM LTD/APX-0440", 11_80_000.0)

    # 13: exact reference, counterparty name spelled out instead of a code
    add_invoice("APX/25-26/0441", "greater_noida_tooling", 10_20_000.0, 10)
    add_bank_row("NEFT", date(2026, 12, 18), "APEX AUTO OEM LTD/GREATER NOIDA TOOLING APX-0441", 10_20_000.0)

    # 14: fuzzy-only - no reference, no recognisable supplier name, no amount coincidence
    add_bank_row("NEFT", date(2026, 12, 9), "APEX AUTO OEM LTD", 18_50_000.0)

    raw_rows.sort(key=lambda row: row[0])
    bank_rows: list[dict] = []
    balance = 22_00_000.0
    for idx, (day, narration, credit) in enumerate(raw_rows, start=1):
        balance += credit
        bank_rows.append(
            {
                "txn_id": f"B{idx:03d}",
                "value_date": day.isoformat(),
                "narration": narration,
                "debit": "0",
                "credit": f"{credit:.2f}",
                "balance": f"{balance:.2f}",
            }
        )

    # A real GSTR-1 has exactly one filer. The hero upload bundles one
    # filing per supplier involved this month (see parse_gstr1_bundle).
    invoices_by_supplier: dict[str, list[dict]] = {}
    for row in invoices:
        invoices_by_supplier.setdefault(row["supplier"], []).append(row)
    credit_notes_by_supplier: dict[str, list[dict]] = {}
    for cn in credit_notes:
        credit_notes_by_supplier.setdefault(cn["supplier"], []).append(cn)

    gstr1_bundle = [
        {
            "gstin": suppliers[supplier_key]["gstin"],
            "fp": "122026",
            "b2b": [
                {
                    "ctin": BUYER_GSTIN,
                    "inv": [
                        {"inum": row["invoice_no"], "idt": date.fromisoformat(row["invoice_date"]).strftime("%d-%m-%Y"), "val": row["value"]}
                        for row in rows
                    ],
                }
            ],
            "cdnr": [
                {
                    "ctin": BUYER_GSTIN,
                    "nt": [
                        {
                            "nt_num": cn["credit_note_no"],
                            "against_inum": cn["against_invoice_no"],
                            "ntdt": date.fromisoformat(cn["note_date"]).strftime("%d-%m-%Y"),
                            "val": cn["value"],
                        }
                        for cn in credit_notes_by_supplier.get(supplier_key, [])
                    ],
                }
            ]
            if credit_notes_by_supplier.get(supplier_key)
            else [],
        }
        for supplier_key, rows in invoices_by_supplier.items()
    ]

    return gstr1_bundle, bank_rows, invoices, credit_notes


def write_json(name: str, payload) -> None:
    (SEED_DIR / name).write_text(json.dumps(payload, indent=2, default=str), encoding="utf-8")


def write_csv(name: str, rows: list[dict]) -> None:
    path = SEED_DIR / name
    with path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=["txn_id", "value_date", "narration", "debit", "credit", "balance"])
        writer.writeheader()
        for row in rows:
            writer.writerow(row)


def generate_fixtures() -> dict:
    config = get_config()
    as_of = config.demo_as_of_date
    suppliers = build_suppliers()
    udyam = build_udyam_cache(suppliers)
    history, at_risk = build_invoices(suppliers, as_of)
    gstr1_bundle, bank_rows, hero_invoices, credit_notes = build_hero_upload(suppliers, as_of)
    extra_buyers = build_extra_buyers(suppliers, as_of)

    gstin_by_key = {key: s["gstin"] for key, s in suppliers.items()}
    history, historical_credit_notes = assign_deduction_scenarios(history, gstin_by_key, BUYER_GSTIN, DEDUCTION_RNG_SEED)
    for idx, buyer in enumerate(extra_buyers):
        buyer["history"], extra_notes = assign_deduction_scenarios(
            buyer["history"], gstin_by_key, buyer["gstin"], DEDUCTION_RNG_SEED + idx + 1
        )
        historical_credit_notes.extend(extra_notes)

    SEED_DIR.mkdir(parents=True, exist_ok=True)
    all_buyers_json = [
        {"gstin": BUYER_GSTIN, "name": BUYER_NAME, "location": "Greater Noida, UP", "sector": "Auto OEM (anchor)"}
    ] + [{"gstin": b["gstin"], "name": b["name"], "location": b["location"], "sector": b["sector"]} for b in extra_buyers]
    write_json("buyers.json", all_buyers_json)
    write_json(
        "suppliers.json",
        [
            {k: v for k, v in s.items() if k != "spec"}
            for s in suppliers.values()
        ],
    )
    write_json("udyam_cache.json", udyam)
    write_json(
        "invoices.json",
        {
            "buyer_gstin": BUYER_GSTIN,
            "history": history,
            "at_risk": at_risk,
            "hero_upload": hero_invoices,
            "hero_credit_notes": credit_notes,
        },
    )
    write_json("gstr1_hero.json", gstr1_bundle)
    write_csv("bank_hero.csv", bank_rows)

    return {
        "suppliers": suppliers,
        "history": history,
        "at_risk": at_risk,
        "udyam": udyam,
        "hero_invoices": hero_invoices,
        "hero_credit_notes": credit_notes,
        "bank_rows": bank_rows,
        "extra_buyers": extra_buyers,
        "historical_credit_notes": historical_credit_notes,
    }


def load_into_db(fixtures: dict) -> None:
    engine = make_engine()
    Base.metadata.drop_all(engine)
    Base.metadata.create_all(engine)
    suppliers = fixtures["suppliers"]
    gstin_by_key = {key: s["gstin"] for key, s in suppliers.items()}

    with Session(engine) as session:
        session.add(BuyerRow(gstin=BUYER_GSTIN, name=BUYER_NAME, location="Greater Noida, UP", sector="Auto OEM (anchor)"))

        for key, s in suppliers.items():
            session.add(
                SupplierRow(
                    supplier_id=key,
                    gstin=s["gstin"],
                    name=s["name"],
                    udyam_type=s["udyam_type"],
                    activity=s["activity"],
                    agreed_days=s["agreed_days"],
                    written_contract=s["written_contract"],
                    initially_visible=s["initially_visible"],
                )
            )

        for rec in fixtures["udyam"]:
            session.add(
                UdyamRecordRow(
                    gstin=rec["gstin"],
                    enterprise_type=rec["enterprise_type"],
                    activity=rec["activity"],
                    nic_2digit=rec["nic_2digit"],
                    classification_year=rec["classification_year"],
                    valid_from=date.fromisoformat(rec["valid_from"]),
                    valid_to=date.fromisoformat(rec["valid_to"]) if rec["valid_to"] else None,
                    surrendered=rec["surrendered"],
                )
            )

        for row in fixtures["history"]:
            session.add(
                InvoiceRow(
                    invoice_no=row["invoice_no"],
                    buyer_gstin=BUYER_GSTIN,
                    supplier_gstin=gstin_by_key[row["supplier"]],
                    invoice_date=date.fromisoformat(row["invoice_date"]),
                    acceptance_date=date.fromisoformat(row["acceptance_date"]),
                    value=row["value"],
                    status="PAID",
                    paid_date=date.fromisoformat(row["paid_date"]),
                    source_batch="seed",
                    tds_pct_applied=row.get("tds_pct_applied", 0.0),
                    credited_amount=row.get("credited_amount"),
                    deduction_narration=row.get("deduction_narration"),
                )
            )

        for row in fixtures["at_risk"]:
            session.add(
                InvoiceRow(
                    invoice_no=row["invoice_no"],
                    buyer_gstin=BUYER_GSTIN,
                    supplier_gstin=gstin_by_key[row["supplier"]],
                    invoice_date=date.fromisoformat(row["invoice_date"]),
                    acceptance_date=date.fromisoformat(row["acceptance_date"]),
                    value=row["value"],
                    status="UNPAID",
                    source_batch="seed",
                )
            )

        for buyer in fixtures["extra_buyers"]:
            session.add(BuyerRow(gstin=buyer["gstin"], name=buyer["name"], location=buyer["location"], sector=buyer["sector"]))
            for row in buyer["history"]:
                session.add(
                    InvoiceRow(
                        invoice_no=row["invoice_no"],
                        buyer_gstin=buyer["gstin"],
                        supplier_gstin=gstin_by_key[row["supplier"]],
                        invoice_date=date.fromisoformat(row["invoice_date"]),
                        acceptance_date=date.fromisoformat(row["acceptance_date"]),
                        value=row["value"],
                        status="PAID",
                        paid_date=date.fromisoformat(row["paid_date"]),
                        source_batch="seed",
                        tds_pct_applied=row.get("tds_pct_applied", 0.0),
                        credited_amount=row.get("credited_amount"),
                        deduction_narration=row.get("deduction_narration"),
                    )
                )
            for row in buyer["at_risk"]:
                session.add(
                    InvoiceRow(
                        invoice_no=row["invoice_no"],
                        buyer_gstin=buyer["gstin"],
                        supplier_gstin=gstin_by_key[row["supplier"]],
                        invoice_date=date.fromisoformat(row["invoice_date"]),
                        acceptance_date=date.fromisoformat(row["acceptance_date"]),
                        value=row["value"],
                        status="UNPAID",
                        source_batch="seed",
                    )
                )

        compliance_items_path = SEED_DIR / "compliance_items.json"
        if compliance_items_path.exists():
            for item in json.loads(compliance_items_path.read_text(encoding="utf-8")):
                session.add(
                    ComplianceItemRow(
                        id=item["id"],
                        owner_gstin=item["owner_gstin"],
                        type=item["type"],
                        title=item["title"],
                        due_date=date.fromisoformat(item["due_date"]),
                        document_ref=item["document_ref"],
                        done=item["document_ref"] is not None,
                    )
                )

        disputes_path = SEED_DIR / "disputes.json"
        if disputes_path.exists():
            for d in json.loads(disputes_path.read_text(encoding="utf-8")):
                session.add(
                    DisputeRow(
                        id=d["id"],
                        supplier_gstin=d["supplier_gstin"],
                        buyer_gstin=d["buyer_gstin"],
                        subject=d["subject"],
                    )
                )
                for e in d["events"]:
                    session.add(
                        DisputeEventRow(
                            dispute_id=d["id"],
                            timestamp=datetime.fromisoformat(e["timestamp"]),
                            actor=e["actor"],
                            type=e["type"],
                            text=e["text"],
                            attachment_ref=e.get("attachment_ref"),
                        )
                    )

        for note in fixtures.get("historical_credit_notes", []):
            session.add(
                CreditNoteRow(
                    credit_note_no=note["credit_note_no"],
                    against_invoice_no=note["against_invoice_no"],
                    buyer_gstin=note["buyer_gstin"],
                    supplier_gstin=note["supplier_gstin"],
                    note_date=date.fromisoformat(note["note_date"]),
                    value=note["value"],
                )
            )

        # Note: the hero_upload invoices and credit note are deliberately
        # NOT pre-seeded here. They are written to data/seed/gstr1_hero.json
        # etc. by generate_fixtures() above, and only enter demo.db when
        # /api/reconcile/run actually parses and reconciles that upload -
        # same code path as a judge's own CSV. See app/api/reconciliation.py.

        session.add(DemoStateRow(id=1, stage="initial"))
        session.commit()


def main() -> None:
    fixtures = generate_fixtures()
    load_into_db(fixtures)
    n_history = len(fixtures["history"])
    n_at_risk = len(fixtures["at_risk"])
    print(f"Seeded {DB_PATH} with {n_history} historical trails and {n_at_risk} at-risk invoices across {len(fixtures['suppliers'])} suppliers.")


if __name__ == "__main__":
    main()
