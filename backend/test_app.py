"""Runs the real model on the sample photos. Start with: python -m pytest"""
import io
from pathlib import Path

import pytest

import app as backend

SAMPLES = Path(__file__).parent / "uploads"


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setattr(backend, "RESULT_FOLDER", tmp_path)
    return backend.app.test_client()


def scan(client, data: bytes, name="photo.jpg"):
    return client.post("/detect", data={"image": (io.BytesIO(data), name)})


def test_photo_is_read_by_the_model(client):
    photo = (SAMPLES / "Broken-Solar-Panels-and-Recycling.png.webp").read_bytes()
    answer = scan(client, photo, "../../evil.jpg")
    assert answer.status_code == 200
    found = answer.json["detections"]
    assert found == sorted(found, key=lambda d: -d["confidence"])
    assert all(d["name"] in backend.model.names.values() and 35 <= d["confidence"] <= 100 for d in found)
    assert client.get(answer.json["image"]).mimetype == "image/jpeg"


def test_empty_picture_has_no_defect(client):
    import cv2
    import numpy as np

    black = cv2.imencode(".png", np.zeros((320, 320, 3), np.uint8))[1].tobytes()
    assert scan(client, black).json["detections"] == []


@pytest.mark.parametrize("data", [b"", b"not a photo"])
def test_other_files_are_refused(client, data):
    answer = scan(client, data)
    assert answer.status_code == 400 and answer.json["error"]


def test_missing_and_too_large(client):
    assert client.post("/detect").status_code == 400
    assert scan(client, b"0" * (11 * 1024 * 1024)).status_code == 413
