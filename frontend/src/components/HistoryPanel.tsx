import { History, Trash2, TriangleAlert } from "lucide-react"

import type { HistoryEntry } from "../types"

interface HistoryPanelProps {
  entries: HistoryEntry[]
  onClear: () => void
}

export function HistoryPanel({ entries, onClear }: HistoryPanelProps) {
  return (
    <section className="rounded-card border border-line bg-surface">
      <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
        <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
          <History size={16} strokeWidth={1.75} aria-hidden="true" />
          Session history
          <span className="font-mono text-xs text-ink-3">
            {entries.length}
          </span>
        </h2>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-xs text-ink-3 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <Trash2 size={14} aria-hidden="true" />
            Clear
          </button>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-sm text-ink-2">
            Classified images from this session will appear here.
          </p>
          <p className="mt-1 text-xs text-ink-3">
            History is kept in memory only and clears on reload.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {entries.map((entry) => (
            <li
              key={entry.id}
              className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-surface-2/40"
            >
              <img
                src={entry.thumbnailUrl}
                alt=""
                className="size-11 shrink-0 rounded-control border border-line object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-sm font-medium">
                  {entry.isUnknown ? (
                    <span className="inline-flex shrink-0 items-center gap-1 text-warn">
                      <TriangleAlert size={13} aria-hidden="true" />
                      Unknown / Not Recognised
                    </span>
                  ) : (
                    <span className="truncate text-ink">
                      {entry.predictedClass}
                    </span>
                  )}
                </p>
                <p className="truncate text-xs text-ink-3">{entry.fileName}</p>
              </div>
              <div className="text-right">
                <p
                  className={`font-mono text-sm tabular-nums ${
                    entry.recognized ? "text-secondary" : "text-warn"
                  }`}
                >
                  {(entry.confidence * 100).toFixed(1)}%
                </p>
                <p className="font-mono text-xs text-ink-3">
                  {entry.createdAt.toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
