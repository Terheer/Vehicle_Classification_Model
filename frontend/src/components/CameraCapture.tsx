import { AlertTriangle, Camera, Loader2, X } from "lucide-react"
import { useCallback, useEffect, useRef, useState } from "react"

interface CameraCaptureProps {
  open: boolean
  onClose: () => void
  onCapture: (file: File) => void
}

function cameraErrorMessage(error: unknown): string {
  if (error instanceof DOMException) {
    switch (error.name) {
      case "NotAllowedError":
      case "SecurityError":
        return "Camera permission was denied. Allow access in your browser settings and try again."
      case "NotFoundError":
      case "OverconstrainedError":
        return "No usable camera was found on this device."
      case "NotReadableError":
        return "The camera is already in use by another application."
    }
  }
  return "Could not access the camera. Check your browser permissions and try again."
}

export function CameraCapture({ open, onClose, onCapture }: CameraCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [capturing, setCapturing] = useState(false)

  const supported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  const displayedError =
    error ?? (supported ? null : "This browser does not support camera capture.")

  useEffect(() => {
    if (!open) return

    let cancelled = false

    if (!navigator.mediaDevices?.getUserMedia) {
      return
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "environment" }, audio: false })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop())
          return
        }
        streamRef.current = stream
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          void videoRef.current.play().catch(() => {
            // Autoplay can be blocked; the video still renders once playing starts.
          })
        }
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        setError(cameraErrorMessage(caught))
      })

    return () => {
      cancelled = true
      streamRef.current?.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKey)
    return () => window.removeEventListener("keydown", handleKey)
  }, [open, onClose])

  const handleCapture = useCallback(() => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0) return

    setCapturing(true)
    const canvas = document.createElement("canvas")
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const context = canvas.getContext("2d")
    if (!context) {
      setError("Could not capture the frame. Try again.")
      setCapturing(false)
      return
    }

    context.drawImage(video, 0, 0, canvas.width, canvas.height)
    canvas.toBlob(
      (blob) => {
        setCapturing(false)
        if (!blob) {
          setError("Could not capture the frame. Try again.")
          return
        }
        const file = new File([blob], `camera-${Date.now()}.jpg`, {
          type: "image/jpeg",
        })
        onCapture(file)
      },
      "image/jpeg",
      0.92,
    )
  }, [onCapture])

  if (!open) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-canvas/85 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Camera capture"
    >
      <div className="animate-rise w-full max-w-2xl overflow-hidden rounded-card border border-line bg-surface">
        <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-medium text-ink">
            <Camera size={16} strokeWidth={1.75} aria-hidden="true" />
            Capture a photo
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close camera"
            className="rounded-control border border-line p-1.5 text-ink-3 transition-colors hover:border-line-strong hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div className="p-4">
          <div className="relative aspect-video overflow-hidden rounded-control border border-line bg-canvas">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              onPlaying={() => setReady(true)}
              className={`h-full w-full object-cover ${ready ? "" : "opacity-0"}`}
            />
            {!ready && !displayedError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-ink-3">
                <Loader2 size={22} className="animate-spin" aria-hidden="true" />
                <p className="font-mono text-xs">Starting camera…</p>
              </div>
            )}
          </div>

          {displayedError && (
            <div
              role="alert"
              className="mt-3 flex items-start gap-2 rounded-control border border-danger/40 bg-danger/10 px-3 py-2.5 text-sm text-danger"
            >
              <AlertTriangle
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />
              <span>{displayedError}</span>
            </div>
          )}

          <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center justify-center rounded-control border border-line bg-surface-2 px-4 py-2 text-sm font-medium text-ink transition-colors hover:border-line-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleCapture}
              disabled={!ready || Boolean(displayedError) || capturing}
              className="inline-flex items-center justify-center gap-2 rounded-control bg-accent px-4 py-2 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-60"
            >
              {capturing ? (
                <>
                  <Loader2 size={15} className="animate-spin" aria-hidden="true" />
                  Capturing
                </>
              ) : (
                <>
                  <Camera size={15} aria-hidden="true" />
                  Capture &amp; classify
                </>
              )}
            </button>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-ink-3">
            The captured frame is sent straight to the model. Camera access
            requires a secure context (localhost or HTTPS).
          </p>
        </div>
      </div>
    </div>
  )
}
