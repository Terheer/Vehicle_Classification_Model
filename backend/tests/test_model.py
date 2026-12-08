"""Model reconstruction and inference tests."""

from __future__ import annotations

import pytest
import torch
from PIL import Image

from app.config import CLASS_NAMES, MODEL_PATH, NUM_CLASSES, PROJECT_ROOT
from app.inference import predict
from app.model import VehicleCNN, load_model
from app.preprocessing import preprocess_image

SAMPLE_IMAGES = {
    "above_threshold": PROJECT_ROOT / "Truck.jpg",
    "below_threshold": PROJECT_ROOT / "Bus.jpg",
    "high_confidence_wrong": PROJECT_ROOT / "Motorcycle.jpg",
}


def _load_sample(key: str) -> Image.Image:
    path = SAMPLE_IMAGES[key]
    if not path.exists():
        pytest.skip(f"Sample image not available: {path.name}")
    return Image.open(path)


@pytest.fixture(scope="module")
def model():
    return load_model(device=torch.device("cpu"))


def test_checkpoint_matches_architecture_keys():
    state_dict = torch.load(MODEL_PATH, map_location="cpu", weights_only=True)
    reference = VehicleCNN(num_classes=NUM_CLASSES).state_dict()

    assert set(state_dict) == set(reference)
    for key, tensor in reference.items():
        assert tuple(state_dict[key].shape) == tuple(tensor.shape)


def test_checkpoint_loads_strictly(model):
    assert isinstance(model, VehicleCNN)
    assert model.training is False


def test_preprocessing_output_shape():
    image = Image.new("RGB", (640, 480), (120, 130, 140))
    tensor = preprocess_image(image)
    assert tuple(tensor.shape) == (1, 3, 224, 224)


def test_forward_pass_output_shape(model):
    tensor = torch.zeros(1, 3, 224, 224)
    with torch.inference_mode():
        logits = model(tensor)
    assert tuple(logits.shape) == (1, NUM_CLASSES)


def test_prediction_probabilities(model):
    image = Image.new("RGB", (300, 300), (90, 90, 90))
    result = predict(model, image, torch.device("cpu"))

    assert result.predicted_class in CLASS_NAMES
    assert len(result.probabilities) == NUM_CLASSES
    assert set(result.probabilities) == set(CLASS_NAMES)

    total = sum(result.probabilities.values())
    assert total == pytest.approx(1.0, abs=1e-4)

    assert result.probabilities[result.predicted_class] == pytest.approx(
        result.confidence, abs=1e-6
    )
    assert 0.0 <= result.confidence <= 1.0
    assert result.recognized is (result.confidence >= result.threshold)
    assert result.is_unknown is (not result.recognized)


def test_recognition_gate_is_threshold_based(model, monkeypatch):
    image = Image.new("RGB", (300, 300), (90, 90, 90))

    monkeypatch.setattr("app.inference.RECOGNITION_THRESHOLD", 0.0)
    above = predict(model, image, torch.device("cpu"))
    assert above.recognized is True
    assert above.is_unknown is False

    monkeypatch.setattr("app.inference.RECOGNITION_THRESHOLD", 2.0)
    below = predict(model, image, torch.device("cpu"))
    assert below.recognized is False
    assert below.is_unknown is True


def test_valid_vehicle_above_threshold(model):
    """A supported vehicle with top confidence at or above the threshold."""

    result = predict(model, _load_sample("above_threshold"), torch.device("cpu"))

    assert result.predicted_class == "Truck"
    assert result.confidence >= result.threshold
    assert result.recognized is True
    assert result.is_unknown is False


def test_prediction_below_threshold(model):
    """A low-confidence prediction is rejected as unknown."""

    result = predict(model, _load_sample("below_threshold"), torch.device("cpu"))

    assert result.confidence < result.threshold
    assert result.recognized is False
    assert result.is_unknown is True
    # The best-guess class is still returned for transparency.
    assert result.predicted_class in CLASS_NAMES


def test_high_confidence_incorrect_prediction_limitation(model):
    """Document a limitation of confidence thresholding.

    ``Motorcycle.jpg`` is a real motorcycle photo, yet the model scores Truck at
    roughly 93%. Because that is above the threshold, the gate accepts it even
    though the prediction is wrong. This test pins the observed behaviour to make
    the limitation explicit; it says nothing about overall model accuracy.
    """

    result = predict(
        model, _load_sample("high_confidence_wrong"), torch.device("cpu")
    )

    assert result.confidence >= result.threshold
    assert result.recognized is True
    assert result.is_unknown is False
    assert result.predicted_class != "Motorcycle"
