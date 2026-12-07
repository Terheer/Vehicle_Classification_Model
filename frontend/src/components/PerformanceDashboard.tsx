import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Database,
  Info,
  Loader2,
  RefreshCw,
} from "lucide-react"
import { useEffect, useState } from "react"

import { getPerformance } from "../api"
import type {
  PerformanceResponse,
  TrainingEpoch,
  UnavailableMetric,
} from "../types"

export function PerformanceDashboard() {
  const [data, setData] = useState<PerformanceResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let active = true
    getPerformance()
      .then((response) => {
        if (!active) return
        setData(response)
        setError(null)
      })
      .catch((caught: unknown) => {
        if (!active) return
        setError(
          caught instanceof Error
            ? caught.message
            : "Could not load the performance report.",
        )
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [reloadKey])

  const retry = () => {
    setLoading(true)
    setError(null)
    setReloadKey((key) => key + 1)
  }

  if (loading) {
    return (
      <section className="animate-rise">
        <DashboardHeader />
        <div className="mt-6 flex min-h-64 items-center justify-center rounded-card border border-line bg-surface text-ink-2">
          <Loader2 size={20} className="mr-2 animate-spin" aria-hidden="true" />
          <span className="text-sm">Loading documented results…</span>
        </div>
      </section>
    )
  }

  if (error || !data) {
    return (
      <section className="animate-rise">
        <DashboardHeader />
        <div
          role="alert"
          className="mt-6 flex flex-col items-start gap-3 rounded-card border border-danger/40 bg-danger/10 px-5 py-6 text-sm text-danger"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle size={16} aria-hidden="true" />
            {error ?? "The performance report is unavailable."}
          </span>
          <button
            type="button"
            onClick={retry}
            className="inline-flex items-center gap-2 rounded-control border border-danger/40 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-danger/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
          >
            <RefreshCw size={13} aria-hidden="true" />
            Retry
          </button>
        </div>
      </section>
    )
  }

  const bestEpoch = data.training_history.reduce(
    (best, item) => (item.val_accuracy > best.val_accuracy ? item : best),
    data.training_history[0],
  )

  return (
    <section className="animate-rise space-y-6">
      <DashboardHeader />

      <div className="flex items-start gap-2 rounded-card border border-line bg-surface px-4 py-3 text-sm text-ink-2">
        <Info size={16} className="mt-0.5 shrink-0 text-ink-3" aria-hidden="true" />
        <p className="leading-relaxed">
          These are historical results from the original training run, not live
          measurements of the running server. Metrics the notebook never
          recorded are shown as unavailable rather than estimated.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        {data.metrics.map((metric) => (
          <div
            key={metric.key}
            className="rounded-card border border-line bg-surface p-5"
          >
            <p className="text-sm text-ink-3">{metric.label}</p>
            <p className="mt-2 font-mono text-4xl font-semibold tracking-tight tabular-nums text-secondary">
              {metric.value.toLocaleString(undefined, {
                maximumFractionDigits: 2,
              })}
              <span className="ml-1 text-lg text-ink-2">{metric.unit}</span>
            </p>
            <p className="mt-2 text-xs leading-relaxed text-ink-3">
              {metric.detail}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="rounded-card border border-line bg-surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-medium text-ink">
              Accuracy by epoch
            </h2>
            <div className="flex items-center gap-4 text-xs text-ink-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-ink-3" aria-hidden="true" />
                Train
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-0.5 w-4 rounded-full bg-accent" aria-hidden="true" />
                Validation
              </span>
            </div>
          </div>
          <div className="mt-4">
            <AccuracyChart history={data.training_history} />
          </div>
        </div>

        <div className="rounded-card border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
            <Database size={15} strokeWidth={1.75} aria-hidden="true" />
            Dataset & classes
          </h2>
          <dl className="mt-4 space-y-2.5">
            {Object.entries(data.dataset_split).map(([split, count]) => (
              <div
                key={split}
                className="flex items-center justify-between border-b border-line pb-2.5 last:border-b-0 last:pb-0"
              >
                <dt className="text-sm capitalize text-ink-2">{split}</dt>
                <dd className="font-mono text-sm tabular-nums text-ink">
                  {count} images
                </dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 text-xs text-ink-3">Class order</p>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {data.classes.map((name) => (
              <li
                key={name}
                className="rounded-full border border-line bg-surface-2 px-2.5 py-1 text-xs text-ink-2"
              >
                {name}
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="rounded-card border border-line bg-surface">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <h2 className="text-sm font-medium text-ink">Training history</h2>
          <span className="font-mono text-xs text-ink-3">
            best epoch {bestEpoch.epoch}
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[520px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-xs text-ink-3">
                <th scope="col" className="px-5 py-3 font-medium">Epoch</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Train loss</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Train acc.</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Val loss</th>
                <th scope="col" className="px-5 py-3 text-right font-medium">Val acc.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.training_history.map((epoch) => {
                const isBest = epoch.epoch === bestEpoch.epoch
                return (
                  <tr
                    key={epoch.epoch}
                    className={isBest ? "bg-accent/5" : "transition-colors hover:bg-surface-2/40"}
                  >
                    <td className="px-5 py-2.5 font-mono tabular-nums text-ink-2">
                      {epoch.epoch}
                      {isBest && (
                        <span className="ml-2 rounded-full border border-accent/30 bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent">
                          best
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink-2">
                      {epoch.train_loss.toFixed(4)}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink-2">
                      {epoch.train_accuracy.toFixed(2)}%
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink-2">
                      {epoch.val_loss.toFixed(4)}
                    </td>
                    <td className="px-5 py-2.5 text-right font-mono tabular-nums text-secondary">
                      {epoch.val_accuracy.toFixed(2)}%
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-card border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
            <AlertTriangle size={15} strokeWidth={1.75} className="text-warn" aria-hidden="true" />
            Not recorded in the original evaluation
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-3">
            The notebook never logged these metrics, so they are intentionally
            left blank instead of being estimated.
          </p>
        </div>
        <ul className="divide-y divide-line">
          {data.unavailable.map((item) => (
            <UnavailableRow key={item.name} item={item} />
          ))}
        </ul>
      </div>

      <div className="rounded-card border border-line bg-surface p-5">
        <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
          <BookOpen size={15} strokeWidth={1.75} aria-hidden="true" />
          Source
        </h2>
        <p className="mt-2 font-mono text-xs text-ink-2">{data.source}</p>
        <ul className="mt-3 space-y-1.5">
          {data.notes.map((note) => (
            <li key={note} className="flex gap-2 text-xs leading-relaxed text-ink-3">
              <span aria-hidden="true">—</span>
              <span>{note}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

function DashboardHeader() {
  return (
    <div>
      <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
        <BarChart3 size={24} strokeWidth={1.75} aria-hidden="true" />
        Model performance
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
        Documented results from the original ResNet-50 training run, reproduced
        exactly as logged in the notebook.
      </p>
    </div>
  )
}

function UnavailableRow({ item }: { item: UnavailableMetric }) {
  return (
    <li className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <span className="text-sm font-medium text-ink-2">{item.name}</span>
      <span className="max-w-xl text-xs leading-relaxed text-ink-3 sm:text-right">
        {item.reason}
      </span>
    </li>
  )
}

function AccuracyChart({ history }: { history: TrainingEpoch[] }) {
  if (history.length === 0) return null

  const width = 640
  const height = 220
  const padding = { top: 16, right: 16, bottom: 30, left: 42 }
  const innerWidth = width - padding.left - padding.right
  const innerHeight = height - padding.top - padding.bottom
  const count = history.length

  const x = (index: number) =>
    padding.left + (count <= 1 ? innerWidth / 2 : (index / (count - 1)) * innerWidth)
  const y = (value: number) => padding.top + (1 - value / 100) * innerHeight

  const points = (key: "train_accuracy" | "val_accuracy") =>
    history.map((item, index) => `${x(index)},${y(item[key])}`).join(" ")

  const ticks = [0, 25, 50, 75, 100]

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-auto w-full"
      role="img"
      aria-label="Line chart of training and validation accuracy across ten epochs"
    >
      <title>Training and validation accuracy by epoch</title>
      {ticks.map((tick) => (
        <g key={tick}>
          <line
            x1={padding.left}
            x2={width - padding.right}
            y1={y(tick)}
            y2={y(tick)}
            stroke="var(--color-line)"
            strokeWidth={1}
          />
          <text
            x={padding.left - 8}
            y={y(tick) + 4}
            textAnchor="end"
            fontSize={10}
            fill="var(--color-ink-3)"
            fontFamily="var(--font-mono)"
          >
            {tick}%
          </text>
        </g>
      ))}
      {history.map((item, index) => (
        <text
          key={item.epoch}
          x={x(index)}
          y={height - 8}
          textAnchor="middle"
          fontSize={10}
          fill="var(--color-ink-3)"
          fontFamily="var(--font-mono)"
        >
          {item.epoch}
        </text>
      ))}
      <polyline
        points={points("train_accuracy")}
        fill="none"
        stroke="var(--color-ink-3)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <polyline
        points={points("val_accuracy")}
        fill="none"
        stroke="var(--color-accent)"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {history.map((item, index) => (
        <circle
          key={`val-${item.epoch}`}
          cx={x(index)}
          cy={y(item.val_accuracy)}
          r={3}
          fill="var(--color-accent)"
        />
      ))}
    </svg>
  )
}
