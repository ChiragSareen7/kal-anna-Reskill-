const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

export class ApiError extends Error {
  code: string
  details: string[]

  constructor(code: string, message: string, details: string[] = []) {
    super(message)
    this.code = code
    this.details = details
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const error = body?.error
    throw new ApiError(error?.code ?? 'UNKNOWN', error?.message ?? 'Something went wrong.', error?.details ?? [])
  }
  return response.json() as Promise<T>
}

const get = <T>(path: string) => request<T>(path)
const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body === undefined ? undefined : JSON.stringify(body) })

// ---- Types (mirroring backend/app/schemas) ----

export interface RatePoint {
  effective_from: string
  rate_pct: number
  source: string
  verified: boolean
}

export interface AppConfig {
  demo_as_of_date: string
  year_end_date: string
  bank_rate: RatePoint[]
  s16_multiplier: number
  tax_rate: RatePoint[]
  statute: Record<string, string>
  borrowing_rate_default: number
  baseline_days_options: number[]
  minimum_n: { suppliers: number; invoices: number }
  score_params: {
    half_life_days: number
    value_weight: string
    supplier_weight_cap: number
    shrinkage_k: number
    score_min: number
    score_max: number
    sector_prior_score: number
  }
  scope_rules: { include: string[]; review: string[]; exclude: string[] }
  saas_fee_pct: number
  methodology_version: string
}

export interface Buyer {
  gstin: string
  name: string
  location: string
  sector: string
  is_fictional: boolean
}

export interface BuyerScore {
  buyer_gstin: string
  buyer_name: string
  score: number
  band: 'PROMPT_PAYER' | 'MODERATE_RISK' | 'HIGH_DELAY_RISK'
  confidence: 'PROVISIONAL' | 'ESTABLISHED'
  n_suppliers: number
  n_invoices: number
  median_days: number | null
  p75_days: number | null
  pct_within_45: number | null
  trend_90d_days: number | null
  as_of: string
  methodology_version: string
}

export interface HistogramBucket {
  label: string
  count: number
}

export interface BuyerScoreWithHistogram {
  score: BuyerScore
  histogram: HistogramBucket[]
}

export interface RowError {
  row_number: number
  message: string
}

export interface UploadResult {
  accepted_row_count: number
  dropped_row_count: number
  errors: RowError[]
  label: string
}

export interface ReconcileRunResponse {
  match_count: number
  matched_invoice_count: number
  unmatched_count: number
  match_rate: number
  buyer_score: BuyerScore | null
  demo_stage: 'initial' | 'established'
}

export interface MatchedRow {
  txn_id: string
  invoice_no: string
  supplier_name: string
  allocated_amount: number
  confidence: number
  method: string
  tds_pct_applied: number
}

export interface UnmatchedQueueItem {
  txn_id: string
  ai_suggested_invoice_no: string | null
  ai_suggestion_text: string | null
  status: 'PENDING' | 'CONFIRMED' | 'REJECTED'
}

export interface BufferOption {
  label: string
  baseline_days: number
  actual_days: number
  excess_days: number
  c: number
  buffer_pct: number
  rupee_amount: number
}

export interface CfoAlert {
  invoice_no: string
  supplier_name: string
  udyam_type_on_txn_date: string
  activity: string
  amount: number
  acceptance_date: string
  due_date: string
  days_elapsed: number
  days_left_to_due_date: number
  scope_flag: 'INCLUDE' | 'REVIEW' | 'EXCLUDE'
  acceptance_date_inferred: boolean
}

export interface AtRiskResponse {
  buyer_gstin: string
  as_of: string
  year_end_date: string
  days_to_year_end: number
  items: CfoAlert[]
  total_at_risk_amount: number
  total_deferral_amount: number
  data_quality_banner: string | null
}

export interface EarlyPayPreview {
  invoice_no: string
  avoided_timing_cost: number
  avoided_s16_interest: number
  financing_cost: number
  saas_fee: number
  net_benefit: number
}

export interface EarlyPayPreviewResponse {
  previews: EarlyPayPreview[]
  total_net_benefit: number
}

export interface PayoutResponse {
  status: string
  message: string
  invoice_nos: string[]
  total_amount: number
}

export interface MethodMetrics {
  match_rate_overall: number
  match_rate_by_confidence: Record<string, number>
  score_params: AppConfig['score_params']
  legal_basis: Record<string, string>
  minimum_n: { suppliers: number; invoices: number }
  data_as_of: string
}

export const api = {
  health: () => get<{ status: string }>('/api/health'),
  config: () => get<AppConfig>('/api/config'),
  buyers: () => get<Buyer[]>('/api/buyers'),
  buyerScore: (gstin: string) => get<BuyerScoreWithHistogram>(`/api/buyers/${gstin}/score`),

  uploadGstr1: (body: { use_hero_sample: boolean; filings?: unknown[] }) =>
    post<UploadResult>('/api/uploads/gstr1', body),
  uploadBank: (body: { use_hero_sample: boolean; csv_text?: string }) => post<UploadResult>('/api/uploads/bank', body),

  reconcileRun: (body: { use_hero_sample: boolean; filings?: unknown[]; csv_text?: string }) =>
    post<ReconcileRunResponse>('/api/reconcile/run', body),
  reconcileMatches: () => get<MatchedRow[]>('/api/reconcile/matches'),
  reconcileUnmatched: () => get<UnmatchedQueueItem[]>('/api/reconcile/unmatched'),
  confirmUnmatched: (txnId: string) => post<UnmatchedQueueItem>(`/api/reconcile/unmatched/${txnId}/confirm`),
  rejectUnmatched: (txnId: string) => post<UnmatchedQueueItem>(`/api/reconcile/unmatched/${txnId}/reject`),

  quoteBuffer: (body: { value: number; rate: number; baseline_days: number; median_days: number; p75_days: number }) =>
    post<{ options: BufferOption[] }>('/api/quotes/buffer', body),

  cfoAtRisk: (gstin: string) => get<AtRiskResponse>(`/api/cfo/${gstin}/at-risk`),
  earlyPayPreview: (invoiceNos: string[]) =>
    post<EarlyPayPreviewResponse>('/api/cfo/early-pay/preview', { invoice_nos: invoiceNos }),

  simulatePayout: (invoiceNos: string[]) => post<PayoutResponse>('/api/simulate/payout', { invoice_nos: invoiceNos }),

  methodMetrics: () => get<MethodMetrics>('/api/method/metrics'),

  resetDemo: () => post<{ status: string }>('/api/demo/reset'),
}
