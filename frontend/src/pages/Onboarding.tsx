import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Card, PrimaryButton, SecondaryButton } from '../components/ui'

const CONSENT_SCREENS = [
  {
    title: 'Connect your bank',
    body: 'Kal Aana wants to read your bank statement to verify payment dates. (SIMULATED)',
  },
  { title: 'Choose your bank', body: 'HDFC Bank - Current account ••••6281 selected.' },
  { title: 'Review what is shared', body: 'Transaction narration, date, amount. No balance, no other accounts.' },
  {
    title: 'Consent granted (SIMULATED)',
    body: 'Production runs via our NBFC partner’s FIU, not a direct bank connection.',
  },
]

export function Onboarding() {
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [gstin, setGstin] = useState('09AABCS0001A1Z4')
  const [supplierName, setSupplierName] = useState('Shree Precision Auto (Micro)')
  const [consentOpen, setConsentOpen] = useState(false)
  const [consentScreen, setConsentScreen] = useState(0)
  const [consented, setConsented] = useState(false)

  useEffect(() => {
    if (!consentOpen) return
    if (consentScreen >= CONSENT_SCREENS.length - 1) return
    const t = setTimeout(() => setConsentScreen((s) => s + 1), 1100)
    return () => clearTimeout(t)
  }, [consentOpen, consentScreen])

  return (
    <div className="mx-auto max-w-2xl py-6">
      <h1 className="font-display text-3xl font-bold text-ink">Supplier onboarding</h1>
      <p className="mt-1 text-ink-soft">Free. Two minutes. No manual paperwork.</p>

      <div className="mt-6 flex gap-2">
        {[1, 2, 3].map((n) => (
          <div key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? 'bg-orange' : 'bg-ink/10'}`} />
        ))}
      </div>

      {step === 1 ? (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-semibold">Step 1 - Who are you?</h2>
          <label className="mt-4 block text-sm font-medium text-ink-soft">Supplier</label>
          <select
            className="mt-1 w-full rounded-md border border-ink/20 bg-white px-3 py-2 font-mono text-sm"
            value={supplierName}
            onChange={(e) => setSupplierName(e.target.value)}
          >
            <option>Shree Precision Auto (Micro)</option>
            <option>Noida Gears &amp; Forgings (Small)</option>
          </select>
          <label className="mt-4 block text-sm font-medium text-ink-soft">GSTIN</label>
          <input
            className="mt-1 w-full rounded-md border border-ink/20 bg-white px-3 py-2 font-mono text-sm"
            value={gstin}
            onChange={(e) => setGstin(e.target.value)}
          />
          <div className="mt-6 flex justify-end">
            <PrimaryButton onClick={() => setStep(2)}>Continue</PrimaryButton>
          </div>
        </Card>
      ) : null}

      {step === 2 ? (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-semibold">Step 2 - Connect your bank</h2>
          <p className="mt-2 text-sm text-ink-soft">
            Simulated AA consent. Production runs via our NBFC partner's FIU.
          </p>
          <div className="mt-4 flex justify-end gap-3">
            <SecondaryButton
              onClick={() => {
                setConsentOpen(true)
                setConsentScreen(0)
              }}
            >
              Connect bank via Account Aggregator
            </SecondaryButton>
          </div>
          {consented ? (
            <div className="mt-4 flex justify-end">
              <PrimaryButton onClick={() => setStep(3)}>Continue</PrimaryButton>
            </div>
          ) : null}
        </Card>
      ) : null}

      {step === 3 ? (
        <Card className="mt-6">
          <h2 className="font-display text-lg font-semibold">Step 3 - Upload your files</h2>
          <p className="mt-2 text-sm text-ink-soft">GSTR-1 JSON and your bank statement CSV.</p>
          <div className="mt-6 flex justify-end">
            <PrimaryButton onClick={() => navigate('/upload')}>Go to upload</PrimaryButton>
          </div>
        </Card>
      ) : null}

      {consentOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
          <div className="w-full max-w-sm rounded-lg bg-white p-6 shadow-card">
            <p className="font-mono text-xs uppercase tracking-wider text-orange">Simulated · Account Aggregator</p>
            <h3 className="mt-2 font-display text-xl font-bold">{CONSENT_SCREENS[consentScreen].title}</h3>
            <p className="mt-2 text-sm text-ink-soft">{CONSENT_SCREENS[consentScreen].body}</p>
            <div className="mt-5 flex justify-end">
              {consentScreen < CONSENT_SCREENS.length - 1 ? (
                <span className="text-xs text-ink-soft">Continuing…</span>
              ) : (
                <PrimaryButton
                  onClick={() => {
                    setConsentOpen(false)
                    setConsented(true)
                  }}
                >
                  Done
                </PrimaryButton>
              )}
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
