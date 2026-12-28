import { ApiError, BASE_URL } from './api'

export type Confidence = 'HIGH' | 'MEDIUM' | 'LOW' | 'MISSING'
export type FlagSeverity = 'INFO' | 'MEDIUM' | 'HIGH'

export interface ExtractedFieldOut {
  value: unknown
  source_text: string
  clause_ref: string
  paragraph_index: number
  confidence: Confidence
}

export interface FlagOut {
  code: string
  severity: FlagSeverity
  message: string
  clause_ref: string
  source_text: string
}

export interface ContractExtractionOut {
  buyer_party: ExtractedFieldOut
  supplier_party: ExtractedFieldOut
  contract_date: ExtractedFieldOut
  scope: ExtractedFieldOut
  term: ExtractedFieldOut
  price: ExtractedFieldOut
  price_change_clause: ExtractedFieldOut
  payment_terms: ExtractedFieldOut
  interest_on_delay: ExtractedFieldOut
  penalties: ExtractedFieldOut
  delivery_timeline: ExtractedFieldOut
  supplier_obligations: ExtractedFieldOut[]
  buyer_obligations: ExtractedFieldOut[]
  requirements: ExtractedFieldOut[]
  termination_notice: ExtractedFieldOut
  governing_law: ExtractedFieldOut
  dispute_resolution: ExtractedFieldOut
  signatures_present: ExtractedFieldOut
  flags: FlagOut[]
  summary: string
}

export interface ContractCorrectionOut {
  field_name: string
  corrected_value: unknown
  note: string | null
  created_at: string
}

export interface ContractSummaryStats {
  high: number
  medium: number
  info: number
}

export interface ContractListItem {
  id: string
  filename: string
  uploaded_at: string
  buyer: string | null
  supplier: string | null
  contract_date: string | null
  term: string | null
  stats: ContractSummaryStats
  highest_severity: 'HIGH' | 'MEDIUM' | 'INFO' | 'CLEAR'
}

export interface ContractUploadResult {
  id: string
  filename: string
  extraction: ContractExtractionOut
  corrections: ContractCorrectionOut[]
}

export interface ContractDetail {
  id: string
  filename: string
  uploaded_at: string
  owner_gstin: string
  extraction: ContractExtractionOut
  corrections: ContractCorrectionOut[]
}

async function handleResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const error = body?.error
    throw new ApiError(error?.code ?? 'UNKNOWN', error?.message ?? 'Something went wrong.', error?.details ?? [])
  }
  return response.json() as Promise<T>
}

export const contractsApi = {
  list: async (gstin: string): Promise<ContractListItem[]> => {
    const response = await fetch(`${BASE_URL}/api/contracts?gstin=${gstin}`)
    return handleResponse(response)
  },

  detail: async (contractId: string): Promise<ContractDetail> => {
    const response = await fetch(`${BASE_URL}/api/contracts/${contractId}`)
    return handleResponse(response)
  },

  upload: async (ownerGstin: string, file: File): Promise<ContractUploadResult> => {
    const form = new FormData()
    form.append('file', file)
    const response = await fetch(`${BASE_URL}/api/contracts?owner_gstin=${encodeURIComponent(ownerGstin)}`, {
      method: 'POST',
      body: form,
    })
    return handleResponse(response)
  },

  addCorrection: async (
    contractId: string,
    fieldName: string,
    correctedValue: unknown,
    note?: string,
  ): Promise<ContractDetail> => {
    const response = await fetch(`${BASE_URL}/api/contracts/${contractId}/corrections`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ field_name: fieldName, corrected_value: correctedValue, note: note ?? null }),
    })
    return handleResponse(response)
  },
}
