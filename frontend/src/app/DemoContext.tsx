import { createContext, useContext, useState, type ReactNode } from 'react'
import type { BuyerScore, ReconcileRunResponse } from '../lib/api'

interface DemoContextValue {
  lastRun: ReconcileRunResponse | null
  setLastRun: (run: ReconcileRunResponse | null) => void
  payoutSelection: string[]
  setPayoutSelection: (invoiceNos: string[]) => void
  scoreBeforePayout: BuyerScore | null
  setScoreBeforePayout: (score: BuyerScore | null) => void
}

const DemoContext = createContext<DemoContextValue | null>(null)

export function DemoProvider({ children }: { children: ReactNode }) {
  const [lastRun, setLastRun] = useState<ReconcileRunResponse | null>(null)
  const [payoutSelection, setPayoutSelection] = useState<string[]>([])
  const [scoreBeforePayout, setScoreBeforePayout] = useState<BuyerScore | null>(null)
  return (
    <DemoContext.Provider
      value={{ lastRun, setLastRun, payoutSelection, setPayoutSelection, scoreBeforePayout, setScoreBeforePayout }}
    >
      {children}
    </DemoContext.Provider>
  )
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext)
  if (!ctx) throw new Error('useDemo must be used within DemoProvider')
  return ctx
}

export const HERO_BUYER_GSTIN = '09AABCA4821F1Z0'
