export const CLASS_NAMES = ["Bus", "Car", "Truck", "Motorcycle"] as const

export type ClassName = (typeof CLASS_NAMES)[number]

export interface PredictionResponse {
  predicted_class: string
  confidence: number
  probabilities: Record<string, number>
  recognized: boolean
  threshold: number
}

export interface HealthResponse {
  status: "ok" | "degraded"
  model_loaded: boolean
  device: string | null
  classes: string[]
}

export interface HistoryEntry {
  id: string
  fileName: string
  thumbnailUrl: string
  predictedClass: string
  confidence: number
  probabilities: Record<string, number>
  recognized: boolean
  createdAt: Date
}
