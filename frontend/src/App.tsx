import {
  AlertTriangle,
  BarChart3,
  Gauge,
  Layers,
  Loader2,
  ScanLine,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

import { getHealth, predictImage } from "./api"
import { BatchClassifier } from "./components/BatchClassifier"
import { CameraCapture } from "./components/CameraCapture"
import { Hero } from "./components/Hero"
import { HistoryPanel } from "./components/HistoryPanel"
import { ImagePreview } from "./components/ImagePreview"
import { PerformanceDashboard } from "./components/PerformanceDashboard"
import { PredictionResult } from "./components/PredictionResult"
import { UploadDropzone } from "./components/UploadDropzone"
import type {
  HealthResponse,
  HistoryEntry,
  PredictionResponse,
} from "./types"
import { newId } from "./utils"

const VIEWS = [
  { id: "classify", label: "Classify", icon: ScanLine },
  { id: "batch", label: "Batch", icon: Layers },
  { id: "performance", label: "Performance", icon: BarChart3 },
] as const

type View = (typeof VIEWS)[number]["id"]

type Status = "idle" | "classifying" | "done"

interface SelectedImage {
  file: File
  url: string
}

export default function App() {
  const [view, setView] = useState<View>("classify")
  const [health, setHealth] = useState<HealthResponse | null>(null)
  const [healthUnavailable, setHealthUnavailable] = useState(false)
  const [selected, setSelected] = useState<SelectedImage | null>(null)
  const [status, setStatus] = useState<Status>("idle")
  const [result, setResult] = useState<PredictionResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [history, setHistory] = useState<HistoryEntry[]>([])
  const [cameraOpen, setCameraOpen] = useState(false)

  const historyUrls = useRef<string[]>([])
  const resultRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let active = true
    getHealth()
      .then((next) => {
        if (!active) return
        setHealth(next)
        setHealthUnavailable(false)
      })
      .catch(() => {
        if (!active) return
        setHealth(null)
        setHealthUnavailable(true)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!selected) return
    const url = selected.url
    return () => {
      URL.revokeObjectURL(url)
    }
  }, [selected])

  useEffect(() => {
    const urls = historyUrls.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
    }
  }, [])

  useEffect(() => {
    if (status === "done" && resultRef.current) {
      resultRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" })
    }
  }, [status])

  const runClassification = useCallback(async (file: File) => {
    setStatus("classifying")
    setError(null)

    try {
      const response = await predictImage(file)
      setResult(response)
      setStatus("done")

      const thumbnailUrl = URL.createObjectURL(file)
      historyUrls.current.push(thumbnailUrl)

      setHistory((previous) => [
        {
          id: newId(),
          fileName: file.name,
          thumbnailUrl,
          predictedClass: response.predicted_class,
          confidence: response.confidence,
          probabilities: response.probabilities,
          recognized: response.recognized,
          isUnknown: response.is_unknown,
          createdAt: new Date(),
        },
        ...previous,
      ])
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Classification failed. Please try again.",
      )
      setStatus("idle")
    }
  }, [])

  const handleFileSelected = useCallback((file: File) => {
    setError(null)
    setResult(null)
    setStatus("idle")
    setSelected({ file, url: URL.createObjectURL(file) })
  }, [])

  const handleClear = useCallback(() => {
    setSelected(null)
    setResult(null)
    setStatus("idle")
    setError(null)
  }, [])

  const handleClassify = useCallback(() => {
    if (!selected) return
    void runClassification(selected.file)
  }, [selected, runClassification])

  const handleCameraCapture = useCallback(
    (file: File) => {
      setCameraOpen(false)
      setView("classify")
      setResult(null)
      setError(null)
      setSelected({ file, url: URL.createObjectURL(file) })
      void runClassification(file)
    },
    [runClassification],
  )

  const handleClearHistory = useCallback(() => {
    historyUrls.current.forEach((url) => URL.revokeObjectURL(url))
    historyUrls.current = []
    setHistory([])
  }, [])

  const isClassifying = status === "classifying"

  return (
    <div className="min-h-screen">
      <div
        className="h-0.5 w-full bg-gradient-to-r from-accent via-secondary to-highlight"
        aria-hidden="true"
      />
      <header className="border-b border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-8">
          <div className="flex items-center gap-2.5">
            <span className="flex size-8 items-center justify-center rounded-control border border-line bg-surface text-accent">
              <ScanLine size={17} strokeWidth={1.75} aria-hidden="true" />
            </span>
            <span className="text-sm font-semibold tracking-tight">
              VisionClass AI
            </span>
          </div>

          <nav
            aria-label="Primary"
            className="order-3 -mx-1 flex w-full items-center gap-1 overflow-x-auto sm:order-none sm:mx-0 sm:w-auto"
          >
            {VIEWS.map((item) => {
              const active = view === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  aria-current={active ? "page" : undefined}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-control px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                    active
                      ? "bg-surface-2 text-ink"
                      : "text-ink-2 hover:bg-surface-2/60 hover:text-ink"
                  }`}
                >
                  <item.icon size={15} strokeWidth={1.75} aria-hidden="true" />
                  {item.label}
                </button>
              )
            })}
          </nav>

          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 font-mono text-xs text-ink-2">
            <span
              className={`size-1.5 rounded-full ${
                health?.model_loaded ? "bg-positive" : "bg-ink-3"
              }`}
              aria-hidden="true"
            />
            {health?.model_loaded
              ? "MODEL READY"
              : healthUnavailable
                ? "API OFFLINE"
                : "CONNECTING"}
          </span>
        </div>
      </header>

      <main>
        {view === "classify" && (
          <>
            <Hero health={health} healthUnavailable={healthUnavailable} />

            <section
              id="classify"
              className="mx-auto w-full max-w-6xl px-5 pb-14 sm:px-8"
            >
              <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
                <div className="space-y-4">
                  {selected ? (
                    <>
                      <ImagePreview
                        key={selected.url}
                        file={selected.file}
                        url={selected.url}
                        onClear={handleClear}
                        disabled={isClassifying}
                        scanning={isClassifying}
                      />

                      {error && <ErrorBanner message={error} />}

                      {status !== "done" && (
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <button
                            type="button"
                            onClick={handleClassify}
                            disabled={isClassifying}
                            className="inline-flex items-center justify-center gap-2 rounded-control bg-accent px-5 py-2.5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-70"
                          >
                            {isClassifying ? (
                              <>
                                <Loader2
                                  size={16}
                                  className="animate-spin"
                                  aria-hidden="true"
                                />
                                Classifying
                              </>
                            ) : (
                              "Classify image"
                            )}
                          </button>
                          <span className="text-xs text-ink-3">
                            Runs one forward pass on the backend.
                          </span>
                        </div>
                      )}
                    </>
                  ) : (
                    <>
                      <UploadDropzone
                        onFileSelected={handleFileSelected}
                        onError={setError}
                        onCamera={() => setCameraOpen(true)}
                        disabled={isClassifying}
                      />
                      {error && <ErrorBanner message={error} />}
                    </>
                  )}
                </div>

                <div ref={resultRef}>
                  {result ? (
                    <PredictionResult
                      result={result}
                      onClassifyAnother={handleClear}
                    />
                  ) : (
                    <EmptyResult classifying={isClassifying} />
                  )}
                </div>
              </div>
            </section>

            <div className="mx-auto w-full max-w-6xl px-5 pb-16 sm:px-8">
              <HistoryPanel entries={history} onClear={handleClearHistory} />
            </div>
          </>
        )}

        {view === "batch" && (
          <div className="mx-auto w-full max-w-6xl px-5 pt-12 pb-16 sm:px-8">
            <BatchClassifier />
          </div>
        )}

        {view === "performance" && (
          <div className="mx-auto w-full max-w-6xl px-5 pt-12 pb-16 sm:px-8">
            <PerformanceDashboard />
          </div>
        )}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-1 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <p className="text-xs text-ink-3">
            VisionClass AI — ResNet-50 vehicle classifier
          </p>
          <p className="font-mono text-xs text-ink-3">
            Bus · Car · Truck · Motorcycle
          </p>
        </div>
      </footer>

      <CameraCapture
        key={cameraOpen ? "open" : "closed"}
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        onCapture={handleCameraCapture}
      />
    </div>
  )
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-control border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-danger"
    >
      <AlertTriangle
        size={16}
        className="mt-0.5 shrink-0"
        aria-hidden="true"
      />
      <span>{message}</span>
    </div>
  )
}

function EmptyResult({ classifying }: { classifying: boolean }) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-card border border-line bg-surface/60 p-8 text-center">
      <div className="flex size-12 items-center justify-center rounded-control border border-line bg-surface-2 text-ink-2">
        <Gauge size={22} strokeWidth={1.75} aria-hidden="true" />
      </div>
      <p className="mt-4 text-sm font-medium text-ink">
        {classifying ? "Classifying image" : "No prediction yet"}
      </p>
      <p className="mt-1 max-w-xs text-sm leading-relaxed text-ink-2">
        {classifying
          ? "The model is processing the image and will return four class probabilities."
          : "Upload an image and classify it to see the predicted class and the probability breakdown across all four categories."}
      </p>
    </div>
  )
}
