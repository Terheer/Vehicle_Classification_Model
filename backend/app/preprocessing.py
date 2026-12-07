"""Image preprocessing matching the original notebook's inference pipeline.

The notebook used::

    Image.open(path).convert("RGB")
    transforms.Resize((224, 224))
    transforms.ToTensor()
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225])

Note ``Resize((224, 224))`` forces the image to a square and therefore distorts
the aspect ratio; this behaviour is intentionally preserved.
"""

from __future__ import annotations

from io import BytesIO

import torch
from PIL import Image, UnidentifiedImageError
from torchvision import transforms

from .config import IMAGE_SIZE, IMAGENET_MEAN, IMAGENET_STD


class InvalidImageError(ValueError):
    """Raised when uploaded bytes cannot be decoded into a valid image."""


_inference_transform = transforms.Compose(
    [
        transforms.Resize((IMAGE_SIZE, IMAGE_SIZE)),
        transforms.ToTensor(),
        transforms.Normalize(mean=list(IMAGENET_MEAN), std=list(IMAGENET_STD)),
    ]
)


def load_image_from_bytes(data: bytes) -> Image.Image:
    """Decode bytes into a validated PIL image."""

    if not data:
        raise InvalidImageError("The uploaded file is empty.")

    try:
        image = Image.open(BytesIO(data))
        image.load()
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise InvalidImageError("The uploaded file is not a valid image.") from exc

    return image


def preprocess_image(image: Image.Image) -> torch.Tensor:
    """Convert a PIL image to a normalized ``(1, 3, 224, 224)`` tensor."""

    rgb_image = image.convert("RGB")
    tensor = _inference_transform(rgb_image)
    return tensor.unsqueeze(0)
