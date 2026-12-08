import type {
  BatchPredictionResponse,
  HealthResponse,
  PerformanceResponse,
  PredictionResponse,
} from "./types"

// Absolute API origin for deployed builds (e.g. https://api.example.com).
// Empty in local development so requests stay relative and use the Vite proxy.
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "")

function apiUrl(path: string): string {
  return `${API_BASE_URL}${path}`
}

function fallbackMessage(status: number): string {
  if (status === 502 || status === 503 || status === 504) {
    return "The backend is unreachable. Start the FastAPI server on port 8000 and try again."
  }
  return `Request failed with status ${status}.`
}

async function readError(response: Response): Promise<string> {
  try {
    const data: unknown = await response.json()
    if (
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      typeof (data as { detail: unknown }).detail === "string"
    ) {
      return (data as { detail: string }).detail
    }
  } catch {
    // Fall through to the status-based message below.
  }
  return fallbackMessage(response.status)
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch(apiUrl("/api/health"))
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  return (await response.json()) as HealthResponse
}

export async function predictImage(file: File): Promise<PredictionResponse> {
  const body = new FormData()
  body.append("file", file)

  const response = await fetch(apiUrl("/api/predict"), {
    method: "POST",
    body,
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  return (await response.json()) as PredictionResponse
}

export async function predictBatch(
  files: File[],
): Promise<BatchPredictionResponse> {
  const body = new FormData()
  for (const file of files) {
    body.append("files", file)
  }

  const response = await fetch(apiUrl("/api/predict/batch"), {
    method: "POST",
    body,
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  return (await response.json()) as BatchPredictionResponse
}

export async function getPerformance(): Promise<PerformanceResponse> {
  const response = await fetch(apiUrl("/api/performance"))
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  return (await response.json()) as PerformanceResponse
}
