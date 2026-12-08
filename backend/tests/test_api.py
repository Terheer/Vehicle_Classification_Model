"""API endpoint tests using FastAPI's TestClient."""

from __future__ import annotations

from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import CLASS_NAMES, PROJECT_ROOT
from app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def _png_bytes(size: tuple[int, int] = (320, 240), color=(100, 120, 140)) -> bytes:
    buffer = BytesIO()
    Image.new("RGB", size, color).save(buffer, format="PNG")
    return buffer.getvalue()


def test_health(client):
    response = client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "ok"
    assert body["model_loaded"] is True
    assert body["classes"] == CLASS_NAMES


def test_predict_valid_image(client):
    response = client.post(
        "/api/predict",
        files={"file": ("sample.png", _png_bytes(), "image/png")},
    )
    assert response.status_code == 200

    body = response.json()
    assert body["predicted_class"] in CLASS_NAMES
    assert 0.0 <= body["confidence"] <= 1.0
    assert len(body["probabilities"]) == 4
    assert set(body["probabilities"]) == set(CLASS_NAMES)
    assert sum(body["probabilities"].values()) == pytest.approx(1.0, abs=1e-4)
    assert isinstance(body["recognized"], bool)
    assert isinstance(body["is_unknown"], bool)
    assert body["is_unknown"] is (not body["recognized"])
    assert 0.0 <= body["threshold"] <= 1.0
    assert body["recognized"] is (body["confidence"] >= body["threshold"])


def test_predict_returns_unknown_below_threshold(client):
    path = PROJECT_ROOT / "Bus.jpg"
    if not path.exists():
        pytest.skip("Sample image Bus.jpg is not available.")

    response = client.post(
        "/api/predict",
        files={"file": ("Bus.jpg", path.read_bytes(), "image/jpeg")},
    )
    assert response.status_code == 200

    body = response.json()
    assert body["is_unknown"] is True
    assert body["recognized"] is False
    assert body["confidence"] < body["threshold"]
    assert body["predicted_class"] in CLASS_NAMES


def test_predict_rejects_unsupported_type(client):
    response = client.post(
        "/api/predict",
        files={"file": ("notes.txt", b"hello", "text/plain")},
    )
    assert response.status_code == 415


def test_predict_rejects_corrupt_image(client):
    response = client.post(
        "/api/predict",
        files={"file": ("broken.png", b"not really a png", "image/png")},
    )
    assert response.status_code == 400


def test_predict_rejects_oversized_file(client, monkeypatch):
    monkeypatch.setattr("app.main.MAX_UPLOAD_BYTES", 10)
    response = client.post(
        "/api/predict",
        files={"file": ("big.png", _png_bytes(), "image/png")},
    )
    assert response.status_code == 413


def test_multiple_predictions(client):
    for _ in range(3):
        response = client.post(
            "/api/predict",
            files={"file": ("sample.png", _png_bytes(color=(10, 20, 30)), "image/png")},
        )
        assert response.status_code == 200
        assert len(response.json()["probabilities"]) == 4


def test_performance_returns_documented_metrics(client):
    response = client.get("/api/performance")
    assert response.status_code == 200

    body = response.json()
    assert body["source"].endswith("training_notebook.ipynb")
    assert body["classes"] == CLASS_NAMES
    assert body["dataset_split"] == {"train": 280, "validation": 60, "test": 60}

    metric_keys = {metric["key"] for metric in body["metrics"]}
    assert {"validation_accuracy", "test_accuracy"} <= metric_keys

    assert len(body["training_history"]) == 10
    best_epoch = max(body["training_history"], key=lambda item: item["val_accuracy"])
    assert best_epoch["epoch"] == 8

    unavailable_names = {item["name"] for item in body["unavailable"]}
    assert {"Precision", "Recall", "F1-score", "Confusion matrix"} <= unavailable_names


def test_batch_predicts_all_valid_images(client):
    response = client.post(
        "/api/predict/batch",
        files=[
            ("files", ("one.png", _png_bytes(color=(10, 20, 30)), "image/png")),
            ("files", ("two.png", _png_bytes(color=(40, 50, 60)), "image/png")),
            ("files", ("three.png", _png_bytes(color=(70, 80, 90)), "image/png")),
        ],
    )
    assert response.status_code == 200

    body = response.json()
    assert body["total"] == 3
    assert body["succeeded"] == 3
    assert body["failed"] == 0
    assert [item["filename"] for item in body["results"]] == [
        "one.png",
        "two.png",
        "three.png",
    ]

    for item in body["results"]:
        assert item["success"] is True
        assert item["predicted_class"] in CLASS_NAMES
        assert 0.0 <= item["confidence"] <= 1.0
        assert len(item["probabilities"]) == 4
        assert sum(item["probabilities"].values()) == pytest.approx(1.0, abs=1e-4)
        assert item["is_unknown"] is (not item["recognized"])


def test_batch_reports_invalid_files_individually(client):
    response = client.post(
        "/api/predict/batch",
        files=[
            ("files", ("good.png", _png_bytes(), "image/png")),
            ("files", ("notes.txt", b"hello", "text/plain")),
            ("files", ("broken.png", b"not really a png", "image/png")),
        ],
    )
    assert response.status_code == 200

    body = response.json()
    assert body["total"] == 3
    assert body["succeeded"] == 1
    assert body["failed"] == 2

    good, wrong_type, corrupt = body["results"]
    assert good["success"] is True
    assert wrong_type["success"] is False and wrong_type["error"]
    assert corrupt["success"] is False and corrupt["error"]


def test_batch_rejects_too_many_files(client, monkeypatch):
    monkeypatch.setattr("app.main.MAX_BATCH_FILES", 2)
    response = client.post(
        "/api/predict/batch",
        files=[
            ("files", ("one.png", _png_bytes(), "image/png")),
            ("files", ("two.png", _png_bytes(), "image/png")),
            ("files", ("three.png", _png_bytes(), "image/png")),
        ],
    )
    assert response.status_code == 400
