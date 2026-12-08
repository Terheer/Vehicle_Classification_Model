"""Inference logic, kept separate from API routing."""

from __future__ import annotations

from dataclasses import dataclass

import torch
from PIL import Image

from .config import CLASS_NAMES, RECOGNITION_THRESHOLD
from .model import VehicleCNN
from .preprocessing import preprocess_image


@dataclass(frozen=True)
class PredictionResult:
    """Outcome of a single forward pass.

    ``recognized`` is a heuristic: the model always predicts one of the four
    classes, so a low top-class probability is the only available signal that
    the image may not belong to the supported set.
    """

    predicted_class: str
    confidence: float
    probabilities: dict[str, float]
    recognized: bool
    threshold: float

    @property
    def is_unknown(self) -> bool:
        """True when the top confidence is below the acceptance threshold."""

        return not self.recognized


@torch.inference_mode()
def predict(
    model: VehicleCNN,
    image: Image.Image,
    device: torch.device,
    threshold: float | None = None,
) -> PredictionResult:
    """Run a real forward pass and return softmax probabilities.

    Args:
        model: model already switched to ``eval`` mode.
        image: a PIL image.
        device: device the model lives on.
        threshold: acceptance threshold. Defaults to the configured
            ``RECOGNITION_THRESHOLD``; the default is resolved at call time so a
            single configured value is used everywhere.
    """

    effective_threshold = (
        RECOGNITION_THRESHOLD if threshold is None else threshold
    )

    tensor = preprocess_image(image).to(device)

    logits = model(tensor)
    probabilities = torch.softmax(logits, dim=1).squeeze(0).cpu()

    confidence, index = torch.max(probabilities, dim=0)
    predicted_class = CLASS_NAMES[index.item()]

    confidence_value = float(confidence.item())

    return PredictionResult(
        predicted_class=predicted_class,
        confidence=confidence_value,
        probabilities={
            class_name: float(probabilities[i].item())
            for i, class_name in enumerate(CLASS_NAMES)
        },
        recognized=confidence_value >= effective_threshold,
        threshold=effective_threshold,
    )
