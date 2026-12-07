import type { CSSProperties } from "react"

import { CLASS_NAMES } from "../types"

interface ConfidenceBreakdownProps {
  probabilities: Record<string, number>
  predictedClass: string
  highlight?: boolean
}

export function ConfidenceBreakdown({
  probabilities,
  predictedClass,
  highlight = true,
}: ConfidenceBreakdownProps) {
  return (
    <ul className="space-y-3.5">
      {CLASS_NAMES.map((name) => {
        const value = probabilities[name] ?? 0
        const percent = value * 100
        const isPredicted = highlight && name === predictedClass

        return (
          <li key={name}>
            <div className="flex items-baseline justify-between gap-3">
              <span
                className={`text-sm ${
                  isPredicted
                    ? "font-semibold text-ink"
                    : "font-normal text-ink-2"
                }`}
              >
                {name}
              </span>
              <span
                className={`font-mono text-sm tabular-nums ${
                  isPredicted ? "text-accent-strong" : "text-ink-3"
                }`}
              >
                {percent.toFixed(1)}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`${name} confidence`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(percent)}
              className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"
            >
              <div
                className={`confidence-bar h-full rounded-full ${
                  isPredicted ? "bg-accent" : "bg-ink-3"
                }`}
                style={
                  {
                    "--bar-width": `${percent}%`,
                  } as CSSProperties
                }
              />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
