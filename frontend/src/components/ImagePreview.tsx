import { X } from "lucide-react"
import { useState } from "react"

interface ImagePreviewProps {
  file: File
  url: string
  onClear: () => void
  disabled?: boolean
  scanning?: boolean
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function ImagePreview({
  file,
  url,
  onClear,
  disabled = false,
  scanning = false,
}: ImagePreviewProps) {
  const [dimensions, setDimensions] = useState<string | null>(null)

  return (
    <div className="rounded-card border border-line bg-surface p-3">
      <div className="relative overflow-hidden rounded-control bg-canvas">
        <img
          src={url}
          alt={`Preview of ${file.name}`}
          onLoad={(event) =>
            setDimensions(
              `${event.currentTarget.naturalWidth} × ${event.currentTarget.naturalHeight}`,
            )
          }
          className="mx-auto max-h-[420px] w-full object-contain"
        />
        {scanning && (
          <div
            className="pointer-events-none absolute inset-0 bg-canvas/30"
            aria-hidden="true"
          >
            <div className="scan-sweep absolute inset-x-0 h-20 -translate-y-1/2 bg-gradient-to-b from-transparent via-accent/35 to-transparent" />
            <span className="absolute right-3 bottom-3 rounded-full border border-line bg-surface/90 px-2.5 py-1 font-mono text-xs text-accent-strong">
              analyzing…
            </span>
          </div>
        )}
      </div>

      <div className="flex items-start justify-between gap-3 px-1 pt-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-ink">{file.name}</p>
          <p className="mt-0.5 font-mono text-xs text-ink-3">
            {formatSize(file.size)}
            {dimensions ? ` — ${dimensions}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          disabled={disabled}
          aria-label="Remove selected image"
          className="shrink-0 rounded-control border border-line p-1.5 text-ink-3 transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed"
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}
