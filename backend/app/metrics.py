"""Documented evaluation results from the original training notebook.

Every number in this module is copied verbatim from
``notebooks/training_notebook.ipynb`` (cell outputs). Nothing here is computed
at runtime or estimated: if the notebook did not record a metric, it is listed
under ``UNAVAILABLE_METRICS`` instead of being invented.
"""

from __future__ import annotations

from .config import CLASS_NAMES

NOTEBOOK_SOURCE = "notebooks/training_notebook.ipynb"

# Split sizes printed by the notebook (``random_split`` with a 70/15/15 ratio).
DATASET_SPLIT: dict[str, int] = {
    "train": 280,
    "validation": 60,
    "test": 60,
}

# Metrics that were actually printed during the original run.
#   * Best validation accuracy: "Training complete. Best Val Accuracy: 0.9667"
#     (reached at epoch 8, whose checkpoint was restored before testing).
#   * Test accuracy: "Accuracy of the network on the 10000 test images: 83 %"
#     The notebook printed an integer floor over 60 test images, i.e. 50/60.
DOCUMENTED_METRICS: list[dict[str, object]] = [
    {
        "key": "validation_accuracy",
        "label": "Best validation accuracy",
        "value": 96.67,
        "unit": "%",
        "detail": "Epoch 8 of 10 (0.9667). The best checkpoint was restored before testing.",
    },
    {
        "key": "test_accuracy",
        "label": "Test accuracy",
        "value": 83.0,
        "unit": "%",
        "detail": "Printed as 83% on 60 test images (integer floor of 50/60 = 83.3%).",
    },
]

# Per-epoch train/validation metrics printed during training.
TRAINING_HISTORY: list[dict[str, object]] = [
    {"epoch": 1, "train_loss": 0.7086, "train_accuracy": 74.64, "val_loss": 0.5336, "val_accuracy": 90.00},
    {"epoch": 2, "train_loss": 0.4214, "train_accuracy": 87.14, "val_loss": 2.9435, "val_accuracy": 65.00},
    {"epoch": 3, "train_loss": 0.3044, "train_accuracy": 88.93, "val_loss": 0.5443, "val_accuracy": 90.00},
    {"epoch": 4, "train_loss": 0.2243, "train_accuracy": 94.64, "val_loss": 0.2972, "val_accuracy": 85.00},
    {"epoch": 5, "train_loss": 0.2118, "train_accuracy": 93.57, "val_loss": 0.7739, "val_accuracy": 76.67},
    {"epoch": 6, "train_loss": 0.1347, "train_accuracy": 94.29, "val_loss": 0.4686, "val_accuracy": 81.67},
    {"epoch": 7, "train_loss": 0.0798, "train_accuracy": 97.14, "val_loss": 0.6500, "val_accuracy": 78.33},
    {"epoch": 8, "train_loss": 0.0834, "train_accuracy": 98.21, "val_loss": 0.1132, "val_accuracy": 96.67},
    {"epoch": 9, "train_loss": 0.0427, "train_accuracy": 98.93, "val_loss": 0.1708, "val_accuracy": 91.67},
    {"epoch": 10, "train_loss": 0.0414, "train_accuracy": 98.57, "val_loss": 0.2398, "val_accuracy": 90.00},
]

# The notebook never computed these. They are reported as unavailable rather
# than estimated so the dashboard cannot display invented numbers.
UNAVAILABLE_METRICS: list[dict[str, str]] = [
    {
        "name": "Precision",
        "reason": "The original notebook never computed per-class precision.",
    },
    {
        "name": "Recall",
        "reason": "The original notebook never computed per-class recall.",
    },
    {
        "name": "F1-score",
        "reason": "The original notebook never computed an F1-score.",
    },
    {
        "name": "Confusion matrix",
        "reason": "The original notebook never logged a confusion matrix or the raw test predictions needed to build one.",
    },
]

NOTES: list[str] = [
    "These are historical results from the original training run, not live measurements of the running server.",
    "The notebook printed '10000 test images' in its label, but the actual test split contained 60 images.",
    "Class order comes from torchvision ImageFolder (alphabetical): Bus, Car, Truck, Motorcycle.",
]


def build_performance_payload() -> dict[str, object]:
    """Return the documented performance report for the API response."""

    return {
        "source": NOTEBOOK_SOURCE,
        "classes": list(CLASS_NAMES),
        "dataset_split": dict(DATASET_SPLIT),
        "metrics": [dict(item) for item in DOCUMENTED_METRICS],
        "training_history": [dict(item) for item in TRAINING_HISTORY],
        "unavailable": [dict(item) for item in UNAVAILABLE_METRICS],
        "notes": list(NOTES),
    }
