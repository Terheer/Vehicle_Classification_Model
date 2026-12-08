import {
  AlertTriangle,
  CheckCircle2,
  ImagePlus,
  Layers,
  Loader2,
  RotateCcw,
  SearchX,
  Trash2,
  X,
} from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"
import type { ChangeEvent, DragEvent } from "react"

import { predictBatch } from "../api"
import {
  MAX_REQUEST_BYTES,
  MAX_REQUEST_LABEL,
  MAX_UPLOAD_BYTES,
  MAX_UPLOAD_LABEL,
  formatBytes,
} from "../config"
import type { BatchItemResult } from "../types"
import { newId } from "../utils"

const MAX_FILES = 12

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
  "image/tiff",
  "image/gif",
])

type ItemStatus = "pending" | "classifying" | "done" | "error"

interface BatchItem {
  id: string
  file: File
  url: string
  status: ItemStatus
  result: BatchItemResult | null
  error: string | null
}

export function BatchClassifier() {
  const [items, setItems] = useState<BatchItem[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)

  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const urlsRef = useRef<Set<string>>(new Set())

  useEffect(() => {
    const urls = urlsRef.current
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url))
      urls.clear()
    }
  }, [])

  const addFiles = useCallback(
    (fileList: FileList | File[]) => {
      const incoming = Array.from(fileList)
      if (incoming.length === 0) return

      setError(null)

      const room = MAX_FILES - items.length
      if (room <= 0) {
        setError(`You can queue up to ${MAX_FILES} images at a time.`)
        return
      }

      const accepted: BatchItem[] = []
      let rejectedType = false
      let rejectedSize = false
      let rejectedTotal = false
      let queuedBytes = items.reduce((sum, item) => sum + item.file.size, 0)

      for (const file of incoming.slice(0, room)) {
        if (!ACCEPTED_TYPES.has(file.type)) {
          rejectedType = true
          continue
        }
        if (file.size > MAX_UPLOAD_BYTES) {
          rejectedSize = true
          continue
        }
        if (
          MAX_REQUEST_BYTES > 0 &&
          queuedBytes + file.size > MAX_REQUEST_BYTES
        ) {
          rejectedTotal = true
          continue
        }
        queuedBytes += file.size
        const url = URL.createObjectURL(file)
        urlsRef.current.add(url)
        accepted.push({
          id: newId(),
          file,
          url,
          status: "pending",
          result: null,
          error: null,
        })
      }

      if (incoming.length > room) {
        setError(`Only ${room} more image${room === 1 ? "" : "s"} could be added (limit ${MAX_FILES}).`)
      } else if (rejectedType) {
        setError("Some files were skipped because their type is not supported.")
      } else if (rejectedSize) {
        setError(`Some files were skipped because they exceed ${MAX_UPLOAD_LABEL}.`)
      } else if (rejectedTotal) {
        setError(
          `Some files were skipped because the batch would exceed the ${MAX_REQUEST_LABEL} request limit.`,
        )
      }

      if (accepted.length > 0) {
        setItems((previous) => [...previous, ...accepted])
      }
    },
    [items],
  )

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (event.currentTarget.files) addFiles(event.currentTarget.files)
    event.currentTarget.value = ""
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (busy) return
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (busy) return
    event.preventDefault()
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) setDragging(false)
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    if (busy) return
    addFiles(event.dataTransfer.files)
  }

  const removeItem = useCallback(
    (id: string) => {
      setItems((previous) => {
        const target = previous.find((item) => item.id === id)
        if (target && urlsRef.current.delete(target.url)) {
          URL.revokeObjectURL(target.url)
        }
        return previous.filter((item) => item.id !== id)
      })
    },
    [],
  )

  const clearAll = useCallback(() => {
    urlsRef.current.forEach((url) => URL.revokeObjectURL(url))
    urlsRef.current.clear()
    setItems([])
    setError(null)
  }, [])

  const classifyAll = useCallback(async () => {
    if (items.length === 0 || busy) return

    const queuedBytes = items.reduce((sum, item) => sum + item.file.size, 0)
    if (MAX_REQUEST_BYTES > 0 && queuedBytes > MAX_REQUEST_BYTES) {
      setError(
        `This batch is ${formatBytes(queuedBytes)}, above the ${MAX_REQUEST_LABEL} request limit. Remove some images and try again.`,
      )
      return
    }

    setBusy(true)
    setError(null)
    setItems((previous) =>
      previous.map((item) => ({
        ...item,
        status: "classifying",
        error: null,
      })),
    )

    try {
      const response = await predictBatch(items.map((item) => item.file))
      setItems((previous) =>
        previous.map((item, index) => {
          const result = response.results[index]
          if (!result) {
            return { ...item, status: "error", error: "No result was returned." }
          }
          if (!result.success) {
            return {
              ...item,
              status: "error",
              result,
              error: result.error ?? "Classification failed.",
            }
          }
          return { ...item, status: "done", result, error: null }
        }),
      )
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Batch classification failed. Please try again.",
      )
      setItems((previous) =>
        previous.map((item) =>
          item.status === "classifying"
            ? { ...item, status: "pending" }
            : item,
        ),
      )
    } finally {
      setBusy(false)
    }
  }, [items, busy])

  const completed = items.filter((item) => item.status === "done").length
  const failed = items.filter((item) => item.status === "error").length
  const hasItems = items.length > 0

  return (
    <section className="animate-rise">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-ink sm:text-3xl">
            <Layers size={24} strokeWidth={1.75} aria-hidden="true" />
            Batch classification
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-2">
            Queue up to {MAX_FILES} vehicle photos, run them through the same
            model in one request, and compare category and confidence side by
            side.
          </p>
        </div>
        {hasItems && (
          <span className="font-mono text-xs text-ink-3">
            {items.length} queued · {completed} classified
            {failed > 0 ? ` · ${failed} failed` : ""}
          </span>
        )}
      </div>

      <div
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`mt-6 rounded-card border border-dashed p-6 text-center transition-colors ${
          dragging
            ? "border-accent bg-surface-2"
            : "border-line-strong bg-surface hover:border-ink-3"
        } ${busy ? "pointer-events-none opacity-60" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          className="sr-only"
          onChange={handleChange}
          disabled={busy}
        />
        <div className="mx-auto flex size-11 items-center justify-center rounded-control border border-line bg-surface-2 text-accent">
          <ImagePlus size={20} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <p className="mt-3 text-sm font-medium text-ink">
          {hasItems ? "Add more images" : "Drop multiple vehicle photos here"}
        </p>
        <p className="mt-1 text-xs text-ink-2">
          JPEG · PNG · WEBP · BMP · TIFF · GIF — up to {MAX_UPLOAD_LABEL} each
          {MAX_REQUEST_BYTES > 0
            ? `, ${MAX_REQUEST_LABEL} total per request`
            : ""}
        </p>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="mt-4 inline-flex items-center gap-2 rounded-control border border-line bg-surface-2 px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed"
        >
          Browse files
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-control border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-danger"
        >
          <AlertTriangle
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          <span>{error}</span>
        </div>
      )}

      {hasItems && (
        <div className="mt-6 rounded-card border border-line bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
            <h2 className="text-sm font-medium text-ink">Queued images</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={clearAll}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-control px-2 py-1 text-xs text-ink-3 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Trash2 size={14} aria-hidden="true" />
                Clear all
              </button>
              <button
                type="button"
                onClick={classifyAll}
                disabled={busy}
                className="inline-flex items-center gap-2 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-70"
              >
                {busy ? (
                  <>
                    <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                    Classifying
                  </>
                ) : completed + failed === items.length && items.length > 0 ? (
                  <>
                    <RotateCcw size={15} aria-hidden="true" />
                    Classify again
                  </>
                ) : (
                  <>
                    <Layers size={15} aria-hidden="true" />
                    Classify {items.length} image{items.length === 1 ? "" : "s"}
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-xs text-ink-3">
                  <th scope="col" className="px-5 py-3 font-medium">
                    Image
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Category
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Confidence
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Status
                  </th>
                  <th scope="col" className="w-12 px-4 py-3">
                    <span className="sr-only">Remove</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {items.map((item) => (
                  <BatchRow
                    key={item.id}
                    item={item}
                    busy={busy}
                    onRemove={removeItem}
                  />
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}

interface BatchRowProps {
  item: BatchItem
  busy: boolean
  onRemove: (id: string) => void
}

function BatchRow({ item, busy, onRemove }: BatchRowProps) {
  const result = item.result
  const recognized = result?.recognized ?? false
  const confidenceValue = result?.confidence ?? null
  const confidence =
    confidenceValue !== null ? `${(confidenceValue * 100).toFixed(1)}%` : "—"

  return (
    <tr className="align-middle transition-colors hover:bg-surface-2/40">
      <td className="px-5 py-3">
        <div className="flex items-center gap-3">
          <img
            src={item.url}
            alt=""
            className="size-11 shrink-0 rounded-control border border-line object-cover"
          />
          <span className="max-w-[180px] truncate text-xs text-ink-2">
            {item.file.name}
          </span>
        </div>
      </td>
      <td className="px-4 py-3">
        {item.status === "done" ? (
          recognized ? (
            <span className="font-medium text-ink">{result?.predicted_class}</span>
          ) : (
            <span className="inline-flex items-center gap-1 text-warn">
              <SearchX size={13} aria-hidden="true" />
              Unknown / Not Recognised
            </span>
          )
        ) : item.status === "classifying" ? (
          <span className="inline-flex items-center gap-1.5 text-ink-3">
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
            Working
          </span>
        ) : (
          <span className="text-ink-3">—</span>
        )}
      </td>
      <td className="px-4 py-3">
        <span
          className={`font-mono tabular-nums ${
            item.status === "done"
              ? recognized
                ? "text-secondary"
                : "text-warn"
              : "text-ink-3"
          }`}
        >
          {item.status === "done" ? confidence : "—"}
        </span>
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={item.status} error={item.error} />
      </td>
      <td className="px-4 py-3 text-right">
        <button
          type="button"
          onClick={() => onRemove(item.id)}
          disabled={busy}
          aria-label={`Remove ${item.file.name}`}
          className="rounded-control p-1 text-ink-3 transition-colors hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
        >
          <X size={15} aria-hidden="true" />
        </button>
      </td>
    </tr>
  )
}

function StatusBadge({
  status,
  error,
}: {
  status: ItemStatus
  error: string | null
}) {
  if (status === "done") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-positive/30 bg-positive/10 px-2 py-0.5 text-xs text-positive">
        <CheckCircle2 size={12} aria-hidden="true" />
        Classified
      </span>
    )
  }
  if (status === "error") {
    return (
      <span
        title={error ?? undefined}
        className="inline-flex items-center gap-1 rounded-full border border-danger/30 bg-danger/10 px-2 py-0.5 text-xs text-danger"
      >
        <AlertTriangle size={12} aria-hidden="true" />
        Failed
      </span>
    )
  }
  if (status === "classifying") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full border border-line bg-surface-2 px-2 py-0.5 text-xs text-ink-2">
        <Loader2 size={12} className="animate-spin" aria-hidden="true" />
        Classifying
      </span>
    )
  }
  return (
    <span className="inline-flex items-center rounded-full border border-line px-2 py-0.5 text-xs text-ink-3">
      Queued
    </span>
  )
}
