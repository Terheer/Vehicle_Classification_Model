"""API endpoint tests using FastAPI's TestClient."""

from __future__ import annotations

from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image

from app.config import CLASS_NAMES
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
    assert 0.0 <= body["threshold"] <= 1.0
    assert body["recognized"] is (body["confidence"] >= body["threshold"])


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
