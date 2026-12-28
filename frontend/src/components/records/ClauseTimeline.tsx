import { DayCliffBar } from '../DayCliffBar'

function Milestone({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[3px] border border-rule-hairline bg-paper-sheet px-3 py-3 text-center">
      <p className="font-mono text-[9.5px] uppercase tracking-wide text-ink-muted">{label}</p>
      <p className="mt-1 text-sm font-medium text-ink">{value}</p>
    </div>
  )
}

const NOT_FOUND = 'Not found'

/** A clause timeline strip: term start, an example invoice's payment due
 * date, the delivery window and the termination notice period, plus a
 * DayCliffBar showing payment days against the MSMED Act's 45-day line. */
export function ClauseTimeline({
  contractDate,
  paymentDays,
  deliveryTimeline,
  terminationNotice,
}: {
  contractDate: string | null
  paymentDays: number | null
  deliveryTimeline: string | null
  terminationNotice: string | null
}) {
  return (
    <div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Milestone label="Term Starts" value={contractDate ?? NOT_FOUND} />
        <Milestone label="Delivery Window" value={deliveryTimeline ?? NOT_FOUND} />
        <Milestone label="Termination Notice" value={terminationNotice ?? NOT_FOUND} />
      </div>

      {paymentDays != null ? (
        <div className="mt-6">
          <p className="eyebrow mb-3">Payment Due, After An Example ₹1,00,000 Invoice</p>
          <DayCliffBar
            avgDays={paymentDays}
            legalCapDays={45}
            maxDays={Math.max(90, paymentDays * 1.5)}
            capLabel="45-Day MSMED Line"
            valueLabel={(d) => `${Math.round(d)} Days To Pay`}
            overLabel={(d) => `${d}d past the 45-day line`}
            underLabel={(d) => `${d}d inside the 45-day line`}
          />
        </div>
      ) : (
        <p className="mt-4 text-sm text-ink-muted">No payment-days figure was found to plot against the 45-day line.</p>
      )}
    </div>
  )
}
