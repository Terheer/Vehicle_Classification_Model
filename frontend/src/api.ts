import type { HealthResponse, PredictionResponse } from "./types"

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
    // Fall through to the generic message below.
  }
  return `Request failed with status ${response.status}.`
}

export async function getHealth(): Promise<HealthResponse> {
  const response = await fetch("/api/health")
  if (!response.ok) {
    throw new Error(await readError(response))
  }
  return (await response.json()) as HealthResponse
}

export async function predictImage(file: File): Promise<PredictionResponse> {
  const body = new FormData()
  body.append("file", file)

  const response = await fetch("/api/predict", {
    method: "POST",
    body,
  })

  if (!response.ok) {
    throw new Error(await readError(response))
  }

  return (await response.json()) as PredictionResponse
}
