import { Camera, UploadCloud } from "lucide-react"
import { useRef, useState } from "react"
import type { ChangeEvent, DragEvent } from "react"

import { MAX_UPLOAD_BYTES, MAX_UPLOAD_LABEL } from "../config"

const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/bmp",
  "image/tiff",
  "image/gif",
])

interface UploadDropzoneProps {
  onFileSelected: (file: File) => void
  onError: (message: string) => void
  onCamera?: () => void
  disabled?: boolean
}

export function UploadDropzone({
  onFileSelected,
  onError,
  onCamera,
  disabled = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const dragDepth = useRef(0)
  const [dragging, setDragging] = useState(false)

  const acceptFile = (file: File) => {
    if (!ACCEPTED_TYPES.has(file.type)) {
      onError("Unsupported file type. Upload a JPEG, PNG, WEBP, BMP, TIFF or GIF image.")
      return
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      onError(`That file is larger than ${MAX_UPLOAD_LABEL}. Choose a smaller image.`)
      return
    }
    onFileSelected(file)
  }

  const acceptFileList = (files: FileList | null) => {
    if (!files || files.length === 0) {
      return
    }
    acceptFile(files[0])
  }

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    acceptFileList(event.currentTarget.files)
    event.currentTarget.value = ""
  }

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
    dragDepth.current += 1
    setDragging(true)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (disabled) return
    event.preventDefault()
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = Math.max(0, dragDepth.current - 1)
    if (dragDepth.current === 0) {
      setDragging(false)
    }
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepth.current = 0
    setDragging(false)
    if (disabled) return
    acceptFileList(event.dataTransfer.files)
  }

  return (
    <div
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      data-dragging={dragging || undefined}
      className={`rounded-card border border-dashed p-8 text-center transition-colors ${
        dragging
          ? "border-accent bg-surface-2"
          : "border-line-strong bg-surface hover:border-ink-3"
      } ${disabled ? "pointer-events-none opacity-60" : ""}`}
    >
      <input
        ref={inputRef}
        id="vehicle-image"
        type="file"
        accept="image/*"
        className="sr-only"
        onChange={handleChange}
        disabled={disabled}
      />

      <div className="mx-auto flex size-12 items-center justify-center rounded-control border border-line bg-surface-2 text-accent">
        <UploadCloud size={22} strokeWidth={1.75} aria-hidden="true" />
      </div>

      <p className="mt-4 text-base font-medium text-ink">
        Drop a vehicle photo here
      </p>
      <p className="mt-1 text-sm text-ink-2">
        or choose a file from your device
      </p>

      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
          className="inline-flex items-center gap-2 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed"
        >
          Browse files
        </button>

        {onCamera && (
          <button
            type="button"
            onClick={onCamera}
            disabled={disabled}
            className="inline-flex items-center gap-2 rounded-control border border-line bg-surface-2 px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed"
          >
            <Camera size={15} aria-hidden="true" />
            Use camera
          </button>
        )}
      </div>

      <p className="mt-4 font-mono text-xs text-ink-3">
        JPEG · PNG · WEBP · BMP · TIFF · GIF — up to {MAX_UPLOAD_LABEL}
      </p>
    </div>
  )
}
