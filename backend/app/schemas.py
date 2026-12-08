"""Pydantic request and response schemas."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    model_loaded: bool
    device: str | None = None
    classes: list[str] = Field(default_factory=list)


class PredictionResponse(BaseModel):
    predicted_class: str
    confidence: float = Field(ge=0.0, le=1.0)
    probabilities: dict[str, float]
    recognized: bool
    is_unknown: bool
    threshold: float = Field(ge=0.0, le=1.0)


class BatchItemResult(BaseModel):
    filename: str
    success: bool
    error: str | None = None
    predicted_class: str | None = None
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    probabilities: dict[str, float] | None = None
    recognized: bool | None = None
    is_unknown: bool | None = None
    threshold: float | None = Field(default=None, ge=0.0, le=1.0)


class BatchPredictionResponse(BaseModel):
    results: list[BatchItemResult]
    total: int
    succeeded: int
    failed: int


class PerformanceMetric(BaseModel):
    key: str
    label: str
    value: float
    unit: str
    detail: str


class TrainingEpoch(BaseModel):
    epoch: int
    train_loss: float
    train_accuracy: float
    val_loss: float
    val_accuracy: float


class UnavailableMetric(BaseModel):
    name: str
    reason: str


class PerformanceResponse(BaseModel):
    source: str
    classes: list[str]
    dataset_split: dict[str, int]
    metrics: list[PerformanceMetric]
    training_history: list[TrainingEpoch]
    unavailable: list[UnavailableMetric]
    notes: list[str]
