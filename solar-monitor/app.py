"""Solar panel monitor: receives results from the Raspberry Pi and shows them on a web page."""
import csv
import hmac
import io
import math
import os
import re
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from dotenv import load_dotenv
from flask import Flask, Response, abort, jsonify, render_template, request, send_from_directory, url_for
from PIL import Image, ImageOps

from store import Store, to_text

HERE = Path(__file__).parent
PANEL_NAME = re.compile(r"[A-Za-z0-9][A-Za-z0-9 _-]{0,39}")
READING_ID = re.compile(r"[A-Za-z0-9-]{8,64}")


class BadReading(ValueError):
    """Something in the reading is missing or wrong. The message goes back to the sender."""


def settings() -> dict:
    load_dotenv(HERE / ".env")
    return {
        "DEVICE_KEY": os.getenv("DEVICE_KEY", ""),
        "OFFLINE_AFTER_MINUTES": float(os.getenv("OFFLINE_AFTER_MINUTES", "15")),
        "LOW_CONFIDENCE": float(os.getenv("LOW_CONFIDENCE", "0.7")),
        "KEEP_PHOTOS": int(os.getenv("KEEP_PHOTOS", "500")),
        "DATA_FOLDER": os.getenv("DATA_FOLDER", str(HERE / "data")),
    }


def read_form(form, now: datetime) -> dict:
    panel = form.get("panel_id", "").strip()
    if not PANEL_NAME.fullmatch(panel):
        raise BadReading("panel_id is needed: letters, numbers, spaces, - or _, at most 40")
    status = form.get("status", "").strip().lower()
    if status not in ("clean", "dirty"):
        raise BadReading("status must be clean or dirty")
    try:
        confidence = float(form.get("confidence", ""))
    except ValueError:
        raise BadReading("confidence must be a number from 0 to 1") from None
    if not math.isfinite(confidence) or not 0 <= confidence <= 1:
        raise BadReading("confidence must be a number from 0 to 1")
    captured = now
    if form.get("captured_at"):
        try:
            captured = datetime.fromisoformat(form["captured_at"].replace("Z", "+00:00"))
        except ValueError:
            raise BadReading("captured_at must be a date and time, like 2027-01-01T10:30:00+05:30") from None
        if captured.tzinfo is None:
            raise BadReading("captured_at needs a time zone, like +05:30")
        if captured > now + timedelta(minutes=10):
            raise BadReading("captured_at is in the future: check the clock of the Raspberry Pi")
    reading_id = form.get("reading_id") or str(uuid.uuid4())
    if not READING_ID.fullmatch(reading_id):
        raise BadReading("reading_id must be 8 to 64 letters, numbers or -")
    return {
        "reading_id": reading_id, "panel_id": panel, "status": status, "confidence": confidence,
        "captured_at": to_text(captured), "received_at": to_text(now),
        "photo": None, "demo": int(form.get("demo") == "1"),
    }


def save_photo(upload, folder: Path) -> str:
    """Opens the photo to be sure it is one, and saves a new, smaller JPEG under our own name."""
    try:
        with Image.open(upload.stream, formats=("JPEG", "PNG", "WEBP")) as photo:
            photo = ImageOps.exif_transpose(photo).convert("RGB")
            photo.thumbnail((1280, 1280))
            name = f"{uuid.uuid4().hex}.jpg"
            photo.save(folder / name, "JPEG", quality=85)
            return name
    except (OSError, ValueError, Image.DecompressionBombError):
        raise BadReading("photo must be a JPEG, PNG or WebP image") from None


def create_app(overrides: dict | None = None) -> Flask:
    app = Flask(__name__)
    app.config.update(settings())
    app.config.update(overrides or {})
    app.config["MAX_CONTENT_LENGTH"] = 8 * 1024 * 1024
    store = Store(Path(app.config["DATA_FOLDER"]))

    def shown(row: dict) -> dict:
        return {
            "id": row["id"], "panel_id": row["panel_id"], "status": row["status"],
            "confidence": round(row["confidence"], 4), "captured_at": row["captured_at"],
            "check_by_eye": row["confidence"] < app.config["LOW_CONFIDENCE"],
            "photo": url_for("photo", name=row["photo"]) if row["photo"] else None,
            "demo": bool(row["demo"]),
        }

    def filters() -> tuple[str | None, str | None]:
        status = request.args.get("status") or None
        if status not in (None, "clean", "dirty"):
            abort(400, "status must be clean or dirty")
        return request.args.get("panel") or None, status

    @app.get("/")
    def page():
        return render_template("index.html")

    @app.get("/health")
    def health():
        return jsonify(ok=True)

    @app.post("/api/readings")
    def add_reading():
        key = app.config["DEVICE_KEY"]
        if not key:
            return jsonify(error="DEVICE_KEY is not set on the server"), 503
        if not hmac.compare_digest(request.headers.get("X-Device-Key", "").encode(), key.encode()):
            return jsonify(error="wrong device key"), 401
        try:
            reading = read_form(request.form, datetime.now(timezone.utc))
            before = store.find(reading["reading_id"])
            if before:
                return jsonify(id=before["id"], saved_before=True)
            if request.files.get("photo"):
                reading["photo"] = save_photo(request.files["photo"], store.photos)
        except BadReading as problem:
            return jsonify(error=str(problem)), 400
        new_id = store.add(reading)
        if new_id is None:  # the same reading arrived twice at the same moment
            if reading["photo"]:
                (store.photos / reading["photo"]).unlink(missing_ok=True)
            return jsonify(id=store.find(reading["reading_id"])["id"], saved_before=True)
        if reading["photo"]:
            store.drop_old_photos(app.config["KEEP_PHOTOS"])
        return jsonify(id=new_id, saved_before=False), 201

    @app.get("/api/overview")
    def overview():
        offset = max(-720, min(840, request.args.get("offset", 0, type=int)))
        days = max(1, min(90, request.args.get("days", 14, type=int)))
        now = datetime.now(timezone.utc)
        panels = [shown(row) for row in store.latest_per_panel()]
        last = store.last_received()
        limit = to_text(now - timedelta(minutes=app.config["OFFLINE_AFTER_MINUTES"]))
        return jsonify(
            panels=panels,
            clean=sum(p["status"] == "clean" for p in panels),
            dirty=sum(p["status"] == "dirty" for p in panels),
            last_received=last, online=bool(last and last >= limit),
            per_day=store.per_day(days, offset, now), has_demo=store.has_demo(),
        )

    @app.get("/api/readings")
    def readings():
        limit = max(1, min(500, request.args.get("limit", 50, type=int)))
        return jsonify([shown(row) for row in store.history(*filters(), limit)])

    @app.get("/readings.csv")
    def export():
        text = io.StringIO()
        out = csv.writer(text)
        out.writerow(["captured_at_utc", "panel_id", "status", "confidence", "demo"])
        for row in store.history(*filters(), None):
            out.writerow([row["captured_at"], row["panel_id"], row["status"], row["confidence"], row["demo"]])
        return Response(text.getvalue(), mimetype="text/csv",
                        headers={"Content-Disposition": "attachment; filename=solar-readings.csv"})

    @app.get("/photos/<name>")
    def photo(name: str):
        return send_from_directory(store.photos, name, max_age=86400)

    @app.errorhandler(400)
    @app.errorhandler(404)
    @app.errorhandler(413)
    def failed(problem):
        return jsonify(error=problem.description), problem.code

    return app


if __name__ == "__main__":
    from waitress import serve

    port = int(os.getenv("PORT", "8020"))
    print(f"Solar panel monitor: http://localhost:{port}")
    serve(create_app(), host=os.getenv("HOST", "127.0.0.1"), port=port)
