import os
import uuid
from pathlib import Path

import cv2
import numpy as np
from flask import Flask, jsonify, request, send_from_directory
from flask_cors import CORS
from ultralytics import YOLO

HERE = Path(__file__).parent
RESULT_FOLDER = HERE / "results"
RESULT_FOLDER.mkdir(exist_ok=True)
MIN_CONFIDENCE = 0.35

app = Flask(__name__)
app.config["MAX_CONTENT_LENGTH"] = 10 * 1024 * 1024
CORS(app)

model = YOLO(HERE / "models" / "best.pt")


@app.get("/")
def home():
    return jsonify(status="Solar AI backend running", classes=list(model.names.values()))


@app.get("/results/<filename>")
def get_result(filename: str):
    return send_from_directory(RESULT_FOLDER, filename)


@app.post("/detect")
def detect():
    """Looks for defects in one photo. The best detection comes first."""
    if "image" not in request.files:
        return jsonify(error="No image uploaded"), 400

    data = np.frombuffer(request.files["image"].read(), np.uint8)
    photo = cv2.imdecode(data, cv2.IMREAD_COLOR) if data.size else None
    if photo is None:
        return jsonify(error="This file is not a photo the server can read"), 400

    result = model(photo, conf=MIN_CONFIDENCE, verbose=False)[0]
    detections = sorted(
        (
            {"name": model.names[int(box.cls[0])], "confidence": round(float(box.conf[0]) * 100, 1)}
            for box in result.boxes
        ),
        key=lambda found: found["confidence"],
        reverse=True,
    )

    # Our own file name: the name of the uploaded file is never used
    name = f"{uuid.uuid4().hex}.jpg"
    cv2.imwrite(str(RESULT_FOLDER / name), result.plot())
    return jsonify(detections=detections, image=f"/results/{name}")


@app.errorhandler(413)
def too_large(_problem):
    return jsonify(error="The photo is larger than 10 MB"), 413


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=int(os.getenv("PORT", "5000")))
