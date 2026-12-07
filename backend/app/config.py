"""Application configuration.

Values here reflect the original training notebook
(``notebooks/training_notebook.ipynb``) and must not be changed to fit the
interface. The class order matches the ``ImageFolder`` alphabetical ordering
used during training: Bus, Car, Truck, Motorcycle.
"""

import os
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]

# Prefer the project-local copy when present, otherwise fall back to the
# original checkpoint that already lives in the repository.
_env_model_path = os.getenv("MODEL_PATH")
if _env_model_path:
    MODEL_PATH = Path(_env_model_path).resolve()
else:
    _local_copy = PROJECT_ROOT / "model" / "cnn_model.pth"
    MODEL_PATH = (
        _local_copy if _local_copy.exists() else PROJECT_ROOT / "my_cnn.pth"
    ).resolve()

# Exact class-to-index mapping recovered from the training notebook.
CLASS_NAMES: list[str] = ["Bus", "Car", "Truck", "Motorcycle"]
NUM_CLASSES = len(CLASS_NAMES)

# Input configuration from the notebook's inference transform.
IMAGE_SIZE = 224
IMAGENET_MEAN = (0.485, 0.456, 0.406)
IMAGENET_STD = (0.229, 0.224, 0.225)

# Upload constraints.
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_BYTES", 10 * 1024 * 1024))
MAX_BATCH_FILES = int(os.getenv("MAX_BATCH_FILES", 12))
ALLOWED_CONTENT_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
    "image/bmp",
    "image/tiff",
    "image/gif",
}

# Local frontend origins permitted by CORS.
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

# "auto" selects CUDA when available, otherwise CPU.
DEVICE_PREFERENCE = os.getenv("DEVICE", "auto")

# Closed-set recognition gate. The model has no "unknown" class, so a low
# top-class softmax probability is used as a heuristic signal that the image may
# not belong to any of the four supported classes. This is a confidence check,
# not a guarantee. Override with the RECOGNITION_THRESHOLD environment variable.
RECOGNITION_THRESHOLD = float(os.getenv("RECOGNITION_THRESHOLD", "0.65"))
