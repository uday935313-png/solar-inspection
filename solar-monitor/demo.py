"""Fills an empty monitor with made-up readings, so the page can be seen before the Pi is connected.

Every one is marked as demo data on the page. Delete the "data" folder to remove them.
"""
import io
import random
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

from app import settings
from store import Store, to_text


def drawing(dirty: bool, rng: random.Random) -> bytes:
    picture = Image.new("RGB", (640, 400), (92, 112, 88))
    draw = ImageDraw.Draw(picture)
    draw.rectangle((40, 30, 600, 370), fill=(190, 196, 204))
    for column in range(8):
        for row in range(5):
            x, y = 50 + column * 68.5, 40 + row * 64.5
            draw.rectangle((x, y, x + 64, y + 60), fill=(22, 44, 92 + rng.randint(0, 14)))
            draw.line((x + 21, y, x + 21, y + 60), fill=(92, 116, 160))
            draw.line((x + 43, y, x + 43, y + 60), fill=(92, 116, 160))
    if dirty:
        dust = Image.new("RGBA", picture.size, (0, 0, 0, 0))
        spots = ImageDraw.Draw(dust)
        for _ in range(130):
            x, y, size = rng.randint(45, 590), rng.randint(35, 365), rng.randint(8, 46)
            spots.ellipse((x - size, y - size // 2, x + size, y + size // 2), fill=(176, 146, 98, rng.randint(50, 120)))
        picture.paste(dust.filter(ImageFilter.GaussianBlur(5)), (0, 0), dust.filter(ImageFilter.GaussianBlur(5)))
    draw = ImageDraw.Draw(picture)
    draw.rectangle((0, 378, 640, 400), fill=(0, 0, 0))
    draw.text((8, 383), "DEMO DRAWING, NOT A REAL PHOTO", fill=(255, 255, 255))
    out = io.BytesIO()
    picture.save(out, "JPEG", quality=85)
    return out.getvalue()


def fill(store: Store, now: datetime) -> int:
    rng = random.Random(7)
    count = 0
    for panel in range(1, 7):
        dirt = rng.random() * 0.4
        for step in range(14 * 4, -1, -1):
            dirt = 0.0 if dirt > 1 else dirt + rng.uniform(0, 0.06)
            status = "dirty" if dirt > 0.6 else "clean"
            photo = None
            if step == 0:
                photo = f"{uuid.uuid4().hex}.jpg"
                (store.photos / photo).write_bytes(drawing(status == "dirty", rng))
            moment = to_text(now - timedelta(hours=6 * step, minutes=panel))
            store.add({
                "reading_id": str(uuid.uuid4()), "panel_id": f"Panel {panel}", "status": status,
                "confidence": round(rng.uniform(0.62, 0.7) if abs(dirt - 0.6) < 0.05 else rng.uniform(0.84, 0.99), 4),
                "captured_at": moment, "received_at": moment, "photo": photo, "demo": 1,
            })
            count += 1
    return count


if __name__ == "__main__":
    store = Store(Path(settings()["DATA_FOLDER"]))
    if store.last_received():
        raise SystemExit("There are readings already, so nothing was added.")
    print(f"Added {fill(store, datetime.now(timezone.utc))} demo readings.")
