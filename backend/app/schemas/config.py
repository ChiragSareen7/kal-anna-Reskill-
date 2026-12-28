"""Typed shape of config/config.json. Nothing in here does file I/O."""

from __future__ import annotations

from datetime import date

from pydantic import BaseModel, Field


class RatePoint(BaseModel):
    """One dated value of an externally sourced rate, e.g. the RBI Bank Rate."""

    effective_from: date
    rate_pct: float = Field(gt=0, le=100)
    source: str
    verified: bool


class Statute(BaseModel):
    from_fy_2026_27: str
    before_2026_27: str
    msmed_payment_deadline: str
    msmed_interest: str


class MinimumN(BaseModel):
    suppliers: int = Field(gt=0)
    invoices: int = Field(gt=0)


class ScoreParams(BaseModel):
    half_life_days: int = Field(gt=0)
    value_weight: str
    supplier_weight_cap: float = Field(gt=0, le=1)
    shrinkage_k: int = Field(ge=0)
    score_min: int
    score_max: int
    sector_prior_score: int

    def model_post_init(self, __context: object) -> None:
        if not (self.score_min < self.sector_prior_score < self.score_max):
            raise ValueError("sector_prior_score must lie strictly between score_min and score_max")


class ScopeRules(BaseModel):
    include: list[str]
    review: list[str]
    exclude: list[str]


class DeductionsConfig(BaseModel):
    """Tunables for the Deduction Tracker (Phase 2, Round 1)."""

    tolerance_amount: float = Field(gt=0)
    keywords: list[str] = Field(min_length=1)
    source: str
    verified: bool


class ComplianceConfig(BaseModel):
    """Tunables for the Compliance Calendar (Phase 2, Round 1)."""

    due_soon_days: int = Field(gt=0)
    source: str
    verified: bool


class AppConfig(BaseModel):
    """Root config object. Loaded once at startup from config/config.json."""

    demo_as_of_date: date
    year_end_date: date
    bank_rate: list[RatePoint] = Field(min_length=1)
    s16_multiplier: int = Field(gt=0)
    tax_rate: list[RatePoint] = Field(min_length=1)
    statute: Statute
    borrowing_rate_default: float = Field(gt=0, le=1)
    baseline_days_options: list[int]
    minimum_n: MinimumN
    score_params: ScoreParams
    scope_rules: ScopeRules
    deductions: DeductionsConfig
    compliance: ComplianceConfig
    saas_fee_pct: float = Field(ge=0, le=1)
    assumed_deferral_recovery_days: int = Field(
        gt=0,
        description=(
            "Illustrative assumption for how long a deferred deduction stays tied up after "
            "year-end, used only to size the early-pay simulator's 'avoided timing cost' figure."
        ),
    )
    assumed_further_delay_days: int = Field(
        gt=0,
        description=(
            "Illustrative assumption for how much longer an invoice would stay unpaid if not "
            "paid today, used only to size the early-pay simulator's 'avoided interest' figure - "
            "deliberately a short, bounded horizon rather than projecting all the way to year-end, "
            "so the net benefit can genuinely come out negative for an invoice that isn't due yet."
        ),
    )
    methodology_version: str

    def current_bank_rate(self) -> RatePoint:
        return _latest_effective(self.bank_rate, self.demo_as_of_date)

    def current_tax_rate(self) -> RatePoint:
        return _latest_effective(self.tax_rate, self.demo_as_of_date)


def _latest_effective(points: list[RatePoint], as_of: date) -> RatePoint:
    eligible = [p for p in points if p.effective_from <= as_of]
    candidates = eligible or points
    return max(candidates, key=lambda p: p.effective_from)
