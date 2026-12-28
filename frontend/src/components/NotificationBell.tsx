import { Bell } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { api, type Notification } from '../lib/api'

const SEVERITY_DOT: Record<Notification['severity'], string> = {
  critical: 'bg-vermilion',
  warning: 'bg-ochre',
  info: 'bg-cobalt',
}

export function NotificationBell() {
  const [items, setItems] = useState<Notification[]>([])
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    api
      .notifications()
      .then(setItems)
      .catch(() => {})
    const interval = setInterval(() => {
      api
        .notifications()
        .then(setItems)
        .catch(() => {})
    }, 15000)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((v) => !v)}
        className="relative rounded-[3px] border border-rule-hairline bg-paper-sheet p-2 text-ink-secondary transition hover:border-ink"
        aria-label={items.length > 0 ? `Notifications, ${items.length} unread` : 'Notifications'}
      >
        <Bell size={18} strokeWidth={1.75} />
        {items.length > 0 ? (
          <span
            aria-hidden="true"
            className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-vermilion text-[10px] font-bold text-paper-sheet"
          >
            {items.length}
          </span>
        ) : null}
      </button>
      {open ? (
        <div className="absolute right-0 top-full z-30 mt-2 w-80 rounded-[3px] border border-rule-hairline bg-paper-sheet p-2 shadow-stack">
          <p className="eyebrow px-2 py-1">Notifications</p>
          {items.length === 0 ? (
            <p className="px-2 py-3 text-sm text-ink-muted">Nothing new.</p>
          ) : (
            <div className="max-h-80 space-y-1 overflow-y-auto">
              {items.map((n) => (
                <div key={n.id} className="flex items-start gap-2 rounded-[3px] px-2 py-2 hover:bg-paper-inset">
                  <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${SEVERITY_DOT[n.severity]}`} />
                  <p className="text-xs text-ink">{n.text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}
