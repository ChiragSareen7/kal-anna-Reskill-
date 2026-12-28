import { useRef, useState } from 'react'

const ALLOWED_EXTENSIONS = ['.txt', '.md', '.pdf']
const MAX_BYTES = 5 * 1024 * 1024

function extensionOf(filename: string): string {
  const dot = filename.lastIndexOf('.')
  return dot === -1 ? '' : filename.slice(dot).toLowerCase()
}

/** Drop zone for contract uploads: .txt/.md/.pdf only, max 5 MB, checked
 * client-side first with a readable message - the same rules the server
 * enforces, so a bad file never even leaves the browser. */
export function UploadZone({ onFile, busy = false }: { onFile: (file: File) => void; busy?: boolean }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function validateAndEmit(file: File) {
    const ext = extensionOf(file.name)
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      setError('Only .txt, .md and .pdf files are accepted.')
      return
    }
    if (file.size > MAX_BYTES) {
      setError('File is larger than 5 MB.')
      return
    }
    setError(null)
    onFile(file)
  }

  return (
    <div>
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
          if (file) validateAndEmit(file)
        }}
        onClick={() => inputRef.current?.click()}
        className={`flex min-h-[140px] cursor-pointer flex-col items-center justify-center rounded-[4px] border-2 border-dashed px-4 py-6 text-center transition ${
          dragging ? 'border-cobalt bg-cobalt/5' : 'border-rule-strong bg-paper-inset hover:border-ink'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.md,.pdf"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) validateAndEmit(file)
            e.target.value = ''
          }}
        />
        <p className="font-display text-lg text-ink">{busy ? 'Uploading…' : 'Drop a contract here, or click to browse'}</p>
        <p className="mt-1 text-xs text-ink-secondary">.txt, .md or text-based .pdf · max 5 MB</p>
      </div>
      {error ? <p className="mt-2 text-xs font-medium text-vermilion">{error}</p> : null}
    </div>
  )
}
