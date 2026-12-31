"""Runs on the Raspberry Pi: sends one result to the website.

If the network is down, the reading waits in the "outbox" folder and is sent the next time.

    from send_reading import send
    send("Panel 1", "dirty", 0.94, "photo.jpg")
"""
import json
import os
import shutil
import uuid
from datetime import datetime, timezone
from pathlib import Path

import requests

SERVER = os.getenv("MONITOR_URL", "http://localhost:8020").rstrip("/")
KEY = os.getenv("DEVICE_KEY", "")
OUTBOX = Path(os.getenv("OUTBOX", Path(__file__).parent / "outbox"))


def send(panel_id: str, status: str, confidence: float, photo: str | Path | None = None, **extra) -> bool:
    """Puts the reading in the outbox, then sends everything waiting there. True when all of it is sent."""
    OUTBOX.mkdir(parents=True, exist_ok=True)
    reading_id = str(uuid.uuid4())
    now = datetime.now(timezone.utc)
    reading = {
        "reading_id": reading_id, "panel_id": panel_id, "status": status.lower(),
        "confidence": f"{confidence:.4f}", "captured_at": now.isoformat(timespec="seconds"), **extra,
    }
    name = f"{now:%Y%m%dT%H%M%S%f}-{reading_id}"
    if photo:
        shutil.copyfile(photo, OUTBOX / f"{name}.image")
    # Written under another name first, so a power cut never leaves half a reading
    part = OUTBOX / f"{name}.part"
    part.write_text(json.dumps(reading), encoding="utf-8")
    part.rename(OUTBOX / f"{name}.json")
    return send_waiting()


def send_waiting() -> bool:
    for file in sorted(OUTBOX.glob("*.json")):
        image = file.with_suffix(".image")
        files = {"photo": ("photo", image.read_bytes())} if image.exists() else None
        try:
            answer = requests.post(
                f"{SERVER}/api/readings", data=json.loads(file.read_text(encoding="utf-8")), files=files,
                headers={"X-Device-Key": KEY}, timeout=20,
            )
        except requests.RequestException as problem:
            print(f"Not sent yet, will try again: {type(problem).__name__}")
            return False
        if answer.status_code in (400, 413):  # sending it again can never work
            print(f"Refused by the website, set aside: {answer.text.strip()}")
            file.rename(file.with_suffix(".refused"))
            continue
        if not answer.ok:
            print(f"Not sent yet: the website answered {answer.status_code}")
            return False
        file.unlink()
        image.unlink(missing_ok=True)
    return True
