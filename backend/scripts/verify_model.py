"""Standalone verification of the reconstructed CNN.

Run from the project root:

    backend/.venv/bin/python backend/scripts/verify_model.py

This checks strict checkpoint compatibility and runs real inference on the
sample images, printing genuine softmax probabilities. It exits with a non-zero
status if anything fails.
"""

from __future__ import annotations

import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

import torch  # noqa: E402

from app.config import CLASS_NAMES, MODEL_PATH, PROJECT_ROOT  # noqa: E402
from app.inference import predict  # noqa: E402
from app.model import VehicleCNN, load_model, resolve_device  # noqa: E402
from app.preprocessing import load_image_from_bytes  # noqa: E402

SAMPLE_IMAGES = ["Bus.jpg", "Car.jpg", "Truck.jpg", "Motorcycle.jpg"]


def check_checkpoint() -> None:
    """Verify key set and tensor shapes against the reconstructed model."""

    print(f"Checkpoint: {MODEL_PATH}")
    if not MODEL_PATH.exists():
        raise SystemExit(f"FAIL: checkpoint not found at {MODEL_PATH}")

    state_dict = torch.load(MODEL_PATH, map_location="cpu", weights_only=True)
    reference = VehicleCNN(num_classes=len(CLASS_NAMES)).state_dict()

    expected_keys = set(reference)
    found_keys = set(state_dict)

    missing = sorted(expected_keys - found_keys)
    unexpected = sorted(found_keys - expected_keys)

    shape_mismatches = [
        (key, tuple(state_dict[key].shape), tuple(reference[key].shape))
        for key in expected_keys & found_keys
        if tuple(state_dict[key].shape) != tuple(reference[key].shape)
    ]

    print(f"Checkpoint keys: {len(found_keys)} | model keys: {len(expected_keys)}")
    print(f"Missing keys: {len(missing)} | unexpected keys: {len(unexpected)}")
    print(f"Shape mismatches: {len(shape_mismatches)}")

    for key in missing[:5]:
        print(f"  missing: {key}")
    for key in unexpected[:5]:
        print(f"  unexpected: {key}")
    for key, ckpt_shape, model_shape in shape_mismatches[:5]:
        print(f"  mismatch: {key} {ckpt_shape} != {model_shape}")

    if missing or unexpected or shape_mismatches:
        raise SystemExit("FAIL: checkpoint is not strictly compatible.")
    print("PASS: checkpoint is strictly compatible.\n")


def run_inference() -> int:
    device = resolve_device()
    model = load_model(device=device)
    print(f"Model loaded on {device}; eval mode: {not model.training}\n")

    failures = 0
    for name in SAMPLE_IMAGES:
        path = PROJECT_ROOT / name
        if not path.exists():
            print(f"SKIP: sample image not found: {path}")
            continue

        image = load_image_from_bytes(path.read_bytes())
        result = predict(model, image, device)
        total = sum(result.probabilities.values())

        print(
            f"{name}: predicted={result.predicted_class} "
            f"confidence={result.confidence:.4f} "
            f"recognized={result.recognized} "
            f"is_unknown={result.is_unknown} "
            f"(threshold={result.threshold:.2f})"
        )
        for class_name, probability in result.probabilities.items():
            marker = "  <-" if class_name == result.predicted_class else ""
            print(f"    {class_name:<12} {probability:.6f}{marker}")
        print(f"    probability sum = {total:.6f}")

        if abs(total - 1.0) > 1e-4:
            print(f"    FAIL: probabilities do not sum to 1 for {name}")
            failures += 1

    return failures


def main() -> int:
    check_checkpoint()
    failures = run_inference()
    if failures:
        print(f"\nFAIL: {failures} inference check(s) failed.")
        return 1
    print("\nPASS: model verification complete.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
