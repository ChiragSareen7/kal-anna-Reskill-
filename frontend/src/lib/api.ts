export const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8000'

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
  insights: string[]
}

export interface LeaderboardEntry {
  gstin: string
  name: string
  sector: string
  score: number
  band: BuyerScore['band']
  confidence: BuyerScore['confidence']
  n_suppliers: number
}

export interface Supplier {
  supplier_id: string
  gstin: string
  name: string
  udyam_type: string
  activity: string
  agreed_days: number
  written_contract: boolean
}

export interface SupplierBuyerSummary {
  buyer_gstin: string
  buyer_name: string
  score: number
  band: BuyerScore['band']
  confidence: BuyerScore['confidence']
  outstanding_amount: number
  paid_invoice_count: number
  open_invoice_count: number
  insights: string[]
}

export interface SupplierPaymentRow {
  invoice_no: string
  buyer_name: string
  value: number
  status: 'PAID' | 'UNPAID'
  days_to_pay: number | null
  days_elapsed: number | null
  paid_date: string | null
}

export interface MonthlyAmount {
  month: string
  amount: number
}

export interface SupplierOverviewResponse {
  supplier_gstin: string
  supplier_name: string
  total_outstanding: number
  total_paid_amount: number
  total_invoice_count: number
  buyers: SupplierBuyerSummary[]
  payment_history: SupplierPaymentRow[]
  monthly_received_trend: MonthlyAmount[]
}

export interface BuyerSupplierSummary {
  supplier_gstin: string
  supplier_name: string
  udyam_type: string
  activity: string
  scope_flag: 'INCLUDE' | 'REVIEW' | 'EXCLUDE'
  total_paid: number
  total_outstanding: number
  invoice_count: number
  avg_days_to_pay: number | null
  last_payment_date: string | null
}

export interface BuyerOverviewResponse {
  buyer_gstin: string
  buyer_name: string
  total_paid_amount: number
  total_outstanding: number
  total_invoice_count: number
  total_deferral_amount: number
  total_s16_interest_accrued: number
  suppliers: BuyerSupplierSummary[]
  monthly_paid_trend: MonthlyAmount[]
  scope_breakdown: Record<string, number>
}

export interface ActivityEvent {
  id: string
  kind: 'PAYMENT_ON_TIME' | 'PAYMENT_LATE'
  text: string
  amount: number
  date: string
  days: number | null
}

export interface Notification {
  id: string
  severity: 'info' | 'warning' | 'critical'
  text: string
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

export interface DeductionRowOut {
  invoice_no: string
  buyer_gstin: string
  buyer_name: string
  expected_credit: number
  actual_credited: number
  shortfall: number
  deduction_class: 'TDS_EXPLAINED' | 'CREDIT_NOTE_EXPLAINED' | 'NARRATED_DEDUCTION' | 'UNEXPLAINED_SHORTFALL'
  explanation: string
}

export interface DeductionBuyerTotal {
  buyer_gstin: string
  buyer_name: string
  total_deducted: number
  unexplained_total: number
  row_count: number
}

export interface DeductionClassTotal {
  deduction_class: string
  total_amount: number
  row_count: number
}

export interface DeductionsResponse {
  supplier_gstin: string
  supplier_name: string
  total_deducted: number
  unexplained_total: number
  buyers_with_unexplained_count: number
  by_buyer: DeductionBuyerTotal[]
  by_class: DeductionClassTotal[]
  rows: DeductionRowOut[]
}

export interface ComplianceItemOut {
  id: string
  owner_gstin: string
  type: string
  title: string
  due_date: string
  document_ref: string | null
  done: boolean
  status: 'OK' | 'DUE_SOON' | 'OVERDUE' | 'DONE'
  days_until_due: number
}

export interface ComplianceResponse {
  owner_gstin: string
  owner_name: string
  as_of: string
  due_soon_days: number
  items: ComplianceItemOut[]
  next_due_item_id: string | null
}

export type DisputeEventType = 'RAISED' | 'RESPONSE' | 'EVIDENCE_ADDED' | 'MEETING' | 'PAYMENT' | 'ESCALATED' | 'CLOSED'
export type DisputeActor = 'SUPPLIER' | 'BUYER'
export type DisputeStatus = 'OPEN' | 'ESCALATED' | 'CLOSED'

export interface DisputeEventOut {
  timestamp: string
  actor: DisputeActor
  type: DisputeEventType
  text: string
  attachment_ref: string | null
}

export interface DisputeSummary {
  id: string
  supplier_gstin: string
  buyer_gstin: string
  subject: string
  status: DisputeStatus
  days_open: number
  days_since_last_event: number
  event_count: number
}

export interface DisputeDetail {
  id: string
  supplier_gstin: string
  buyer_gstin: string
  subject: string
  status: DisputeStatus
  days_open: number
  days_since_last_event: number
  events: DisputeEventOut[]
}

export interface NewDisputeEventRequest {
  timestamp: string
  actor: DisputeActor
  type: DisputeEventType
  text: string
  attachment_ref?: string | null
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
  leaderboard: () => get<LeaderboardEntry[]>('/api/buyers/leaderboard'),

  suppliers: () => get<Supplier[]>('/api/suppliers'),
  supplierOverview: (gstin: string) => get<SupplierOverviewResponse>(`/api/suppliers/${gstin}/overview`),

  recentActivity: (limit = 20) => get<ActivityEvent[]>(`/api/activity/recent?limit=${limit}`),
  notifications: () => get<Notification[]>('/api/notifications'),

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
  buyerOverview: (gstin: string) => get<BuyerOverviewResponse>(`/api/cfo/${gstin}/overview`),
  earlyPayPreview: (invoiceNos: string[]) =>
    post<EarlyPayPreviewResponse>('/api/cfo/early-pay/preview', { invoice_nos: invoiceNos }),

  simulatePayout: (invoiceNos: string[]) => post<PayoutResponse>('/api/simulate/payout', { invoice_nos: invoiceNos }),

  methodMetrics: () => get<MethodMetrics>('/api/method/metrics'),

  deductions: (supplierGstin: string) => get<DeductionsResponse>(`/api/deductions/${supplierGstin}`),
  deductionsExportUrl: (supplierGstin: string) => `${BASE_URL}/api/deductions/${supplierGstin}/export.csv`,

  compliance: (gstin: string) => get<ComplianceResponse>(`/api/compliance/${gstin}`),
  complianceCalendarUrl: (gstin: string) => `${BASE_URL}/api/compliance/${gstin}/calendar.ics`,
  markComplianceDone: (gstin: string, itemId: string) =>
    post<ComplianceItemOut>(`/api/compliance/${gstin}/items/${itemId}/mark-done`),
  uploadComplianceDocument: async (gstin: string, itemId: string, file: File): Promise<ComplianceItemOut> => {
    const form = new FormData()
    form.append('file', file)
    const response = await fetch(`${BASE_URL}/api/compliance/${gstin}/items/${itemId}/document`, {
      method: 'POST',
      body: form,
    })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      const error = body?.error
      throw new ApiError(error?.code ?? 'UNKNOWN', error?.message ?? 'Upload failed.', error?.details ?? [])
    }
    return response.json() as Promise<ComplianceItemOut>
  },

  disputes: (gstin: string) => get<DisputeSummary[]>(`/api/disputes?gstin=${gstin}`),
  disputeDetail: (disputeId: string) => get<DisputeDetail>(`/api/disputes/${disputeId}`),
  addDisputeEvent: (disputeId: string, body: NewDisputeEventRequest) =>
    post<DisputeDetail>(`/api/disputes/${disputeId}/events`, body),

  resetDemo: () => post<{ status: string }>('/api/demo/reset'),
}
