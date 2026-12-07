"""CNN architecture reconstruction and checkpoint loading.

The architecture mirrors ``VehicleCNN`` from ``notebooks/training_notebook.ipynb``
exactly: a ``torchvision`` ResNet-50 (no pretrained download, ``weights=None``)
whose fully connected layer is replaced with ``Dropout(0.3)`` followed by a
``Linear(2048, num_classes)``. The ResNet is stored on ``self.model`` so that the
saved checkpoint keys (``model.*``) load without modification.
"""

from __future__ import annotations

from pathlib import Path

import torch
import torch.nn as nn
from torchvision import models

from .config import DEVICE_PREFERENCE, MODEL_PATH, NUM_CLASSES


class ModelLoadError(RuntimeError):
    """Raised when the checkpoint cannot be found or loaded."""


class VehicleCNN(nn.Module):
    """Exact reconstruction of the notebook's model."""

    def __init__(self, num_classes: int) -> None:
        super().__init__()
        # weights=None keeps this fully offline and matches the checkpoint,
        # which was produced from a fine-tuned ResNet-50.
        self.model = models.resnet50(weights=None)

        in_features = self.model.fc.in_features
        self.model.fc = nn.Sequential(
            nn.Dropout(0.3),
            nn.Linear(in_features, num_classes),
        )

    def forward(self, x: torch.Tensor) -> torch.Tensor:  # noqa: D102
        return self.model(x)


def resolve_device(preference: str = DEVICE_PREFERENCE) -> torch.device:
    """Resolve a torch device from a config preference."""

    if preference == "cpu":
        return torch.device("cpu")
    if preference == "cuda":
        if not torch.cuda.is_available():
            raise ModelLoadError("DEVICE=cuda was requested but CUDA is unavailable.")
        return torch.device("cuda")
    return torch.device("cuda" if torch.cuda.is_available() else "cpu")


def load_model(
    model_path: Path = MODEL_PATH,
    device: torch.device | None = None,
) -> VehicleCNN:
    """Build the CNN and load the trained weights.

    Raises:
        ModelLoadError: if the checkpoint is missing or incompatible.
    """

    if device is None:
        device = resolve_device()

    if not model_path.exists():
        raise ModelLoadError(f"Model checkpoint not found at: {model_path}")

    try:
        state_dict = torch.load(
            model_path,
            map_location=device,
            weights_only=True,
        )
    except Exception as exc:  # noqa: BLE001 - surface a clear domain error
        raise ModelLoadError(f"Failed to read checkpoint: {exc}") from exc

    model = VehicleCNN(num_classes=NUM_CLASSES)

    try:
        model.load_state_dict(state_dict, strict=True)
    except RuntimeError as exc:
        raise ModelLoadError(f"Checkpoint is incompatible with architecture: {exc}") from exc

    model.to(device)
    model.eval()
    return model
