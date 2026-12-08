const DEFAULT_MAX_UPLOAD_BYTES = 10 * 1024 * 1024

function readBytes(value: string | undefined, fallback: number): number {
  const parsed = Number(value)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback
}

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    const megabytes = bytes / (1024 * 1024)
    return `${Number.isInteger(megabytes) ? megabytes : megabytes.toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`
}

// Per-image upload limit. On Vercel this should match the platform's request
// body cap (see VITE_MAX_REQUEST_BYTES), because one image is one request.
export const MAX_UPLOAD_BYTES = readBytes(
  import.meta.env.VITE_MAX_UPLOAD_BYTES,
  DEFAULT_MAX_UPLOAD_BYTES,
)
export const MAX_UPLOAD_LABEL = formatBytes(MAX_UPLOAD_BYTES)

// Total multipart request size. `0` disables the check, which suits local
// development where the backend enforces per-file limits. Hosting providers
// such as Vercel cap request bodies (about 4.5 MB), so deployed builds should
// set VITE_MAX_REQUEST_BYTES to that cap to fail fast with a clear message.
export const MAX_REQUEST_BYTES = readBytes(
  import.meta.env.VITE_MAX_REQUEST_BYTES,
  0,
)
export const MAX_REQUEST_LABEL = MAX_REQUEST_BYTES
  ? formatBytes(MAX_REQUEST_BYTES)
  : ""
