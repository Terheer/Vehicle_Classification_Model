"""FastAPI application for VisionClass AI."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware

from .config import (
    ALLOWED_CONTENT_TYPES,
    ALLOWED_ORIGINS,
    CLASS_NAMES,
    MAX_UPLOAD_BYTES,
)
from .inference import predict
from .model import ModelLoadError, load_model, resolve_device
from .preprocessing import InvalidImageError, load_image_from_bytes
from .schemas import HealthResponse, PredictionResponse

logger = logging.getLogger("visionclass")
logging.basicConfig(level=logging.INFO)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Load the model exactly once during startup."""

    try:
        device = resolve_device()
        model = load_model(device=device)
    except ModelLoadError as exc:
        logger.error("Model failed to load: %s", exc)
        app.state.model = None
        app.state.device = None
        app.state.model_error = str(exc)
    else:
        app.state.model = model
        app.state.device = device
        app.state.model_error = None
        logger.info("Model loaded on device: %s", device)

    yield

    app.state.model = None


app = FastAPI(title="VisionClass AI API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health", response_model=HealthResponse)
def health(request: Request) -> HealthResponse:
    """Report API and model status."""

    model_loaded = getattr(request.app.state, "model", None) is not None
    device = getattr(request.app.state, "device", None)
    return HealthResponse(
        status="ok" if model_loaded else "degraded",
        model_loaded=model_loaded,
        device=str(device) if device is not None else None,
        classes=CLASS_NAMES,
    )


@app.post("/api/predict", response_model=PredictionResponse)
async def predict_endpoint(
    request: Request,
    file: UploadFile = File(...),
) -> PredictionResponse:
    """Classify a single uploaded vehicle image."""

    model = getattr(request.app.state, "model", None)
    device = getattr(request.app.state, "device", None)
    if model is None or device is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model is not available. Check the server logs.",
        )

    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file type. Please upload a JPEG, PNG, WEBP, BMP, TIFF or GIF image.",
        )

    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"File is too large. Maximum size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )

    try:
        image = load_image_from_bytes(data)
    except InvalidImageError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        ) from exc

    try:
        result = await run_in_threadpool(predict, model, image, device)
    except Exception as exc:  # noqa: BLE001 - do not leak internals
        logger.exception("Inference failed")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to process the image. Please try again.",
        ) from exc

    return PredictionResponse(
        predicted_class=result.predicted_class,
        confidence=result.confidence,
        probabilities=result.probabilities,
        recognized=result.recognized,
        threshold=result.threshold,
    )
