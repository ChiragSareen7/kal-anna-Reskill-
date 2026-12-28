import type { ExtractedFieldOut } from '../../lib/contracts'

function ObligationColumn({ title, accent, items }: { title: string; accent: string; items: ExtractedFieldOut[] }) {
  return (
    <div>
      <h3 className={`eyebrow ${accent}`}>{title}</h3>
      {items.length === 0 ? (
        <p className="mt-2 text-sm text-ink-muted">No "shall" obligations found for this party.</p>
      ) : (
        <ul className="mt-2 space-y-2.5">
          {items.map((item, i) => (
            <li key={i} className="border-l-2 border-rule-hairline pl-3 text-sm leading-relaxed text-ink-secondary">
              {String(item.value)}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** Side-by-side split of "shall" obligations by subject - what the
 * supplier handles beside what the buyer handles, read straight from the
 * contract text with no interpretation beyond who the sentence's subject
 * is. */
export function ObligationSplit({
  supplierObligations,
  buyerObligations,
}: {
  supplierObligations: ExtractedFieldOut[]
  buyerObligations: ExtractedFieldOut[]
}) {
  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <ObligationColumn title="What the Supplier Handles" accent="text-emerald" items={supplierObligations} />
      <ObligationColumn title="What the Buyer Handles" accent="text-cobalt" items={buyerObligations} />
    </div>
  )
}
