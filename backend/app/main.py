"""FastAPI application for VisionClass AI."""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, File, HTTPException, Request, UploadFile, status
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image

from .config import (
    ALLOWED_CONTENT_TYPES,
    ALLOWED_ORIGIN_REGEX,
    ALLOWED_ORIGINS,
    CLASS_NAMES,
    MAX_BATCH_FILES,
    MAX_UPLOAD_BYTES,
)
from .inference import predict
from .metrics import build_performance_payload
from .model import ModelLoadError, load_model, resolve_device
from .preprocessing import InvalidImageError, load_image_from_bytes
from .schemas import (
    BatchItemResult,
    BatchPredictionResponse,
    HealthResponse,
    PerformanceResponse,
    PredictionResponse,
)

logger = logging.getLogger("visionclass")
logging.basicConfig(level=logging.INFO)


class UploadError(Exception):
    """Validation failure for a single uploaded file."""

    def __init__(self, message: str, status_code: int) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code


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


app = FastAPI(title="VisionClass AI API", version="1.1.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_origin_regex=ALLOWED_ORIGIN_REGEX,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def _read_validated_image(file: UploadFile) -> Image.Image:
    """Validate a single upload and decode it into a PIL image.

    Raises:
        UploadError: with the HTTP status code the single-image endpoint should
            return. The batch endpoint records the message per file instead.
    """

    if file.content_type not in ALLOWED_CONTENT_TYPES:
        raise UploadError(
            "Unsupported file type. Please upload a JPEG, PNG, WEBP, BMP, TIFF or GIF image.",
            status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
        )

    data = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise UploadError(
            f"File is too large. Maximum size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
            status.HTTP_413_CONTENT_TOO_LARGE,
        )

    try:
        return load_image_from_bytes(data)
    except InvalidImageError as exc:
        raise UploadError(str(exc), status.HTTP_400_BAD_REQUEST) from exc


def _require_model(request: Request):
    """Return the loaded model and device, or raise 503."""

    model = getattr(request.app.state, "model", None)
    device = getattr(request.app.state, "device", None)
    if model is None or device is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Model is not available. Check the server logs.",
        )
    return model, device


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


@app.get("/api/performance", response_model=PerformanceResponse)
def performance() -> PerformanceResponse:
    """Return documented evaluation results from the original notebook.

    This is historical, static data. No metric is computed at request time and
    metrics that were never recorded are reported as unavailable.
    """

    return PerformanceResponse(**build_performance_payload())


@app.post("/api/predict", response_model=PredictionResponse)
async def predict_endpoint(
    request: Request,
    file: UploadFile = File(...),
) -> PredictionResponse:
    """Classify a single uploaded vehicle image."""

    model, device = _require_model(request)

    try:
        image = await _read_validated_image(file)
    except UploadError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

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
        is_unknown=result.is_unknown,
        threshold=result.threshold,
    )


@app.post("/api/predict/batch", response_model=BatchPredictionResponse)
async def predict_batch_endpoint(
    request: Request,
    files: list[UploadFile] = File(...),
) -> BatchPredictionResponse:
    """Classify several uploaded images, reporting per-file outcomes.

    Invalid or corrupt files do not fail the whole request; they are reported
    individually so one bad image cannot discard the rest of the batch.
    """

    model, device = _require_model(request)

    if not files:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No files were uploaded.",
        )

    if len(files) > MAX_BATCH_FILES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Too many files. Upload at most {MAX_BATCH_FILES} images per batch.",
        )

    results: list[BatchItemResult] = []

    for file in files:
        filename = file.filename or "image"

        try:
            image = await _read_validated_image(file)
        except UploadError as exc:
            results.append(
                BatchItemResult(filename=filename, success=False, error=exc.message)
            )
            continue

        try:
            result = await run_in_threadpool(predict, model, image, device)
        except Exception:  # noqa: BLE001 - keep the rest of the batch running
            logger.exception("Batch inference failed for %s", filename)
            results.append(
                BatchItemResult(
                    filename=filename,
                    success=False,
                    error="Failed to process this image.",
                )
            )
            continue

        results.append(
            BatchItemResult(
                filename=filename,
                success=True,
                predicted_class=result.predicted_class,
                confidence=result.confidence,
                probabilities=result.probabilities,
                recognized=result.recognized,
                is_unknown=result.is_unknown,
                threshold=result.threshold,
            )
        )

    succeeded = sum(1 for item in results if item.success)
    return BatchPredictionResponse(
        results=results,
        total=len(results),
        succeeded=succeeded,
        failed=len(results) - succeeded,
    )
