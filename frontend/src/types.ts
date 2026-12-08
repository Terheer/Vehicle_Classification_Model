export const CLASS_NAMES = ["Bus", "Car", "Truck", "Motorcycle"] as const

export type ClassName = (typeof CLASS_NAMES)[number]

export interface PredictionResponse {
  predicted_class: string
  confidence: number
  probabilities: Record<string, number>
  recognized: boolean
  is_unknown: boolean
  threshold: number
}

export interface BatchItemResult {
  filename: string
  success: boolean
  error: string | null
  predicted_class: string | null
  confidence: number | null
  probabilities: Record<string, number> | null
  recognized: boolean | null
  is_unknown: boolean | null
  threshold: number | null
}

export interface BatchPredictionResponse {
  results: BatchItemResult[]
  total: number
  succeeded: number
  failed: number
}

export interface PerformanceMetric {
  key: string
  label: string
  value: number
  unit: string
  detail: string
}

export interface TrainingEpoch {
  epoch: number
  train_loss: number
  train_accuracy: number
  val_loss: number
  val_accuracy: number
}

export interface UnavailableMetric {
  name: string
  reason: string
}

export interface PerformanceResponse {
  source: string
  classes: string[]
  dataset_split: Record<string, number>
  metrics: PerformanceMetric[]
  training_history: TrainingEpoch[]
  unavailable: UnavailableMetric[]
  notes: string[]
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
  isUnknown: boolean
  createdAt: Date
}
