import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, ApiError, type UploadResult } from '../lib/api'
import { useDemo } from '../app/DemoContext'
import { Card, PrimaryButton, SecondaryButton, Banner } from '../components/ui'

type DropZoneKind = 'gstr1' | 'bank'

function DropZone({
  title,
  hint,
  accept,
  result,
  onFile,
}: {
  kind: DropZoneKind
  title: string
  hint: string
  accept: string
  result: UploadResult | null
  onFile: (file: File) => void
}) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        const file = e.dataTransfer.files[0]
        if (file) onFile(file)
      }}
      onClick={() => inputRef.current?.click()}
      className={`flex min-h-[160px] cursor-pointer flex-col items-center justify-center rounded-[4px] border-2 border-dashed px-4 py-6 text-center transition ${
        dragging ? 'border-cobalt bg-cobalt/5' : 'border-rule-strong bg-paper-inset hover:border-ink'
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0]
          if (file) onFile(file)
        }}
      />
      <p className="font-display font-semibold text-ink">{title}</p>
      <p className="mt-1 text-xs text-ink-secondary">{hint}</p>
      {result ? (
        <div className="mt-3 w-full rounded-md bg-paper-inset px-3 py-2 text-left text-xs">
          <p className="font-mono text-ink">{result.label}</p>
          {result.dropped_row_count > 0 ? (
            <p className="mt-1 text-down">{result.dropped_row_count} row(s) had readable errors</p>
          ) : (
            <p className="mt-1 text-up">0 dropped rows</p>
          )}
        </div>
      ) : null}
    </div>
  )
}

export function Upload() {
  const navigate = useNavigate()
  const { setLastRun } = useDemo()
  const [useHero, setUseHero] = useState(false)
  const [filings, setFilings] = useState<unknown[] | null>(null)
  const [csvText, setCsvText] = useState<string | null>(null)
  const [gstrResult, setGstrResult] = useState<UploadResult | null>(null)
  const [bankResult, setBankResult] = useState<UploadResult | null>(null)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)

  async function loadHeroSample() {
    setError(null)
    setUseHero(true)
    try {
      const [g, b] = await Promise.all([
        api.uploadGstr1({ use_hero_sample: true }),
        api.uploadBank({ use_hero_sample: true }),
      ])
      setGstrResult(g)
      setBankResult(b)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load the hero sample.')
    }
  }

  async function handleGstr1File(file: File) {
    setError(null)
    setUseHero(false)
    try {
      const text = await file.text()
      const parsed = JSON.parse(text)
      const asArray = Array.isArray(parsed) ? parsed : [parsed]
      const result = await api.uploadGstr1({ use_hero_sample: false, filings: asArray })
      setFilings(asArray)
      setGstrResult(result)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'That file is not readable JSON.')
    }
  }

  async function handleBankFile(file: File) {
    setError(null)
    setUseHero(false)
    try {
      const text = await file.text()
      const result = await api.uploadBank({ use_hero_sample: false, csv_text: text })
      setCsvText(text)
      setBankResult(result)
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'That file is not readable as a bank CSV.')
    }
  }

  const ready = useHero || (filings !== null && csvText !== null)

  async function runReconciliation() {
    setRunning(true)
    setProgress(0)
    setError(null)
    const start = performance.now()
    const raf = () => {
      const t = Math.min(1, (performance.now() - start) / 2000)
      setProgress(t)
      if (t < 1) requestAnimationFrame(raf)
    }
    requestAnimationFrame(raf)
    try {
      const result = await api.reconcileRun(
        useHero
          ? { use_hero_sample: true }
          : { use_hero_sample: false, filings: filings ?? [], csv_text: csvText ?? '' },
      )
      await new Promise((r) => setTimeout(r, 2000))
      setLastRun(result)
      navigate('/reconcile')
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Reconciliation failed.')
      setRunning(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 lg:px-8">
      <h1 className="font-display text-4xl text-ink">Upload your files</h1>
      <p className="mt-1 text-ink-secondary">
        GSTR-1 JSON and your bank statement CSV. We accept only these two formats.
      </p>

      <div className="mt-5">
        <SecondaryButton onClick={loadHeroSample}>Load hero sample</SecondaryButton>
      </div>

      {error ? (
        <div className="mt-4">
          <Banner tone="down">{error}</Banner>
        </div>
      ) : null}

      <div className="mt-6 grid gap-5 sm:grid-cols-2">
        <DropZone
          kind="gstr1"
          title="GSTR-1 JSON"
          hint="Drop your filing, or click to browse"
          accept="application/json"
          result={gstrResult}
          onFile={handleGstr1File}
        />
        <DropZone
          kind="bank"
          title="Bank statement CSV"
          hint="Drop your statement, or click to browse"
          accept=".csv"
          result={bankResult}
          onFile={handleBankFile}
        />
      </div>

      <Card className="mt-6">
        {running ? (
          <div>
            <p className="font-display font-semibold">Running reconciliation…</p>
            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-paper-inset">
              <div className="h-full bg-gradient-to-r from-brand to-up" style={{ width: `${progress * 100}%` }} />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-between">
            <p className="text-sm text-ink-secondary">
              {ready ? 'Ready to run the matching engine.' : 'Load the hero sample or drop both files to continue.'}
            </p>
            <PrimaryButton disabled={!ready} onClick={runReconciliation}>
              Run reconciliation
            </PrimaryButton>
          </div>
        )}
      </Card>
    </div>
  )
}
