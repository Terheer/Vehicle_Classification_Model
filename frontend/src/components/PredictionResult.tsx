import { CheckCircle2, RotateCcw, SearchX } from "lucide-react"

import type { PredictionResponse } from "../types"
import { ConfidenceBreakdown } from "./ConfidenceBreakdown"

interface PredictionResultProps {
  result: PredictionResponse
  onClassifyAnother: () => void
}

export function PredictionResult({
  result,
  onClassifyAnother,
}: PredictionResultProps) {
  const { recognized } = result
  const confidencePercent = (result.confidence * 100).toFixed(1)
  const thresholdPercent = (result.threshold * 100).toFixed(0)

  return (
    <section
      aria-live="polite"
      className="animate-rise rounded-card border border-line bg-surface"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 p-5">
        <div>
          <p className="text-sm text-ink-3">
            {recognized ? "Predicted class" : "Result"}
          </p>
          <div className="mt-1 flex items-center gap-2">
            {recognized ? (
              <CheckCircle2
                size={22}
                strokeWidth={2}
                className="text-accent"
                aria-hidden="true"
              />
            ) : (
              <SearchX
                size={22}
                strokeWidth={2}
                className="text-warn"
                aria-hidden="true"
              />
            )}
            <p
              className={`font-semibold tracking-tight ${
                recognized ? "text-3xl text-ink" : "text-2xl text-warn"
              }`}
            >
              {recognized ? result.predicted_class : "Unknown / Not Recognised"}
            </p>
          </div>
          {!recognized && (
            <p className="mt-2 max-w-sm text-sm leading-relaxed text-ink-2">
              This image could not be confidently classified into a supported
              category (Bus, Car, Truck, or Motorcycle).
            </p>
          )}
        </div>

        {recognized ? (
          <div className="text-right">
            <p className="font-mono text-3xl font-semibold tabular-nums text-secondary">
              {confidencePercent}
              <span className="text-lg">%</span>
            </p>
            <p className="text-sm text-ink-3">confidence</p>
          </div>
        ) : (
          <span className="inline-flex items-center rounded-full border border-warn/30 bg-warn/10 px-3 py-1 text-xs font-medium text-warn">
            Below {thresholdPercent}% threshold
          </span>
        )}
      </div>

      <div className="border-t border-line p-5">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-ink">
            {recognized ? "Confidence breakdown" : "Model scores"}
          </h3>
          <span className="font-mono text-xs text-ink-3">softmax</span>
        </div>
        <div className="mt-4">
          <ConfidenceBreakdown
            probabilities={result.probabilities}
            predictedClass={result.predicted_class}
            highlight={recognized}
          />
        </div>
        {!recognized && (
          <p className="mt-4 text-xs leading-relaxed text-ink-3">
            No class reached the {thresholdPercent}% confidence threshold, so
            this image is reported as Unknown / Not Recognised. The scores above
            are the model's best guesses, not a confident match.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-line p-5 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xs text-xs leading-relaxed text-ink-3">
          Scores are the model's estimated probabilities, not a guarantee of
          correctness.
        </p>
        <button
          type="button"
          onClick={onClassifyAnother}
          className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-control border border-line bg-surface-2 px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-line-strong hover:bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <RotateCcw size={15} aria-hidden="true" />
          Classify another
        </button>
      </div>
    </section>
  )
}
