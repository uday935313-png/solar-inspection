import io
from datetime import datetime, timedelta, timezone

import pytest
import requests
from PIL import Image

import demo
import send_reading
from app import create_app
from store import Store, to_text

KEY = "test-key"


@pytest.fixture
def client(tmp_path):
    return create_app({"DEVICE_KEY": KEY, "DATA_FOLDER": str(tmp_path), "KEEP_PHOTOS": 2, "LOW_CONFIDENCE": 0.7,
                       "OFFLINE_AFTER_MINUTES": 15, "TESTING": True}).test_client()


def picture() -> io.BytesIO:
    out = io.BytesIO()
    Image.new("RGB", (2000, 1000), "navy").save(out, "PNG")
    out.seek(0)
    return out


def post(client, key=KEY, photo=None, **values):
    data = {"panel_id": "Panel 1", "status": "clean", "confidence": "0.95", **values}
    if photo:
        data["photo"] = (photo, "../../evil.png")
    return client.post("/api/readings", data=data, headers={"X-Device-Key": key})


def test_empty_monitor(client):
    data = client.get("/api/overview").json
    assert data["panels"] == [] and data["online"] is False and data["last_received"] is None
    assert len(data["per_day"]) == 14
    assert client.get("/").status_code == 200


def test_a_reading_is_shown(client):
    assert post(client, status="Dirty", confidence="0.61", photo=picture()).status_code == 201
    data = client.get("/api/overview").json
    assert (data["clean"], data["dirty"], data["online"]) == (0, 1, True)
    panel = data["panels"][0]
    assert panel["check_by_eye"] is True
    photo = client.get(panel["photo"])
    assert photo.mimetype == "image/jpeg"
    assert Image.open(io.BytesIO(photo.data)).size == (1280, 640)


def test_wrong_or_missing_key(client, tmp_path):
    assert post(client, key="wrong").status_code == 401
    assert post(client, key="").status_code == 401
    without = create_app({"DEVICE_KEY": "", "DATA_FOLDER": str(tmp_path)}).test_client()
    assert post(without, key="").status_code == 503
    assert client.get("/api/readings").json == []


@pytest.mark.parametrize("values", [
    {"panel_id": ""}, {"panel_id": "<script>"}, {"panel_id": "=1+1"}, {"status": "broken"}, {"confidence": "95"},
    {"confidence": "nan"}, {"confidence": "high"}, {"captured_at": "today"}, {"captured_at": "2026-01-01T10:00:00"},
    {"captured_at": "2999-01-01T10:00:00Z"}, {"reading_id": "../x"}, {"photo": io.BytesIO(b"not a photo")},
])
def test_wrong_readings_are_refused(client, values):
    answer = post(client, **values)
    assert answer.status_code == 400 and answer.json["error"]
    assert client.get("/api/readings").json == []


def test_same_reading_twice_is_saved_once(client):
    assert post(client, reading_id="abcd-1234").status_code == 201
    again = post(client, reading_id="abcd-1234")
    assert again.status_code == 200 and again.json["saved_before"] is True
    assert len(client.get("/api/readings").json) == 1


def test_a_late_reading_does_not_replace_a_newer_one(client):
    post(client, status="clean")
    earlier = (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat()
    post(client, status="dirty", captured_at=earlier)
    assert client.get("/api/overview").json["panels"][0]["status"] == "clean"


def test_filters_and_csv(client):
    post(client)
    post(client, panel_id="Panel 2", status="dirty")
    assert [r["panel_id"] for r in client.get("/api/readings?status=dirty").json] == ["Panel 2"]
    assert len(client.get("/api/readings?panel=Panel 1").json) == 1
    assert client.get("/api/readings?status=x").status_code == 400
    assert len(client.get("/readings.csv?panel=Panel 2").text.strip().splitlines()) == 2


def test_only_the_newest_photos_are_kept(client, tmp_path):
    for _ in range(4):
        post(client, photo=picture())
    rows = client.get("/api/readings").json
    assert [bool(r["photo"]) for r in rows] == [True, True, False, False]
    assert len(list((tmp_path / "photos").iterdir())) == 2


def test_photos_stay_in_their_folder(client):
    assert client.get("/photos/..%2Freadings.db").status_code == 404


def test_days_follow_the_viewers_time_zone(tmp_path):
    store = Store(tmp_path)
    late = datetime(2027, 1, 1, 20, 0, tzinfo=timezone.utc)  # already 2 January in India
    store.add({"reading_id": "a", "panel_id": "P", "status": "clean", "confidence": 1, "captured_at": to_text(late),
               "received_at": to_text(late), "photo": None, "demo": 0})
    assert store.per_day(2, 330, late)[-1] == {"day": "2027-01-02", "clean": 1, "dirty": 0}
    assert store.per_day(2, 0, late)[-1] == {"day": "2027-01-01", "clean": 1, "dirty": 0}


def test_demo_data_is_marked(client, tmp_path):
    assert demo.fill(Store(tmp_path), datetime.now(timezone.utc)) == 6 * 57
    data = client.get("/api/overview").json
    assert data["has_demo"] and len(data["panels"]) == 6 and all(p["photo"] for p in data["panels"])


def test_pi_keeps_readings_until_the_network_is_back(client, tmp_path, monkeypatch):
    monkeypatch.setattr(send_reading, "OUTBOX", tmp_path / "outbox")
    monkeypatch.setattr(send_reading, "KEY", KEY)
    (tmp_path / "shot.png").write_bytes(picture().read())

    def down(*args, **kwargs):
        raise requests.ConnectionError

    def up(address, data, files, headers, timeout):
        form = {**data, **({"photo": (io.BytesIO(files["photo"][1]), "photo")} if files else {})}
        answer = client.post("/api/readings", data=form, headers=headers)
        out = requests.Response()
        out.status_code, out._content = answer.status_code, answer.data
        return out

    monkeypatch.setattr(requests, "post", down)
    assert send_reading.send("Panel 1", "Dirty", 0.9, tmp_path / "shot.png") is False
    monkeypatch.setattr(requests, "post", up)
    assert send_reading.send("Panel 1", "broken", 0.9) is True  # refused, and must not block the others
    assert send_reading.send("Panel 1", "clean", 0.9) is True
    rows = client.get("/api/readings").json
    assert sorted(r["status"] for r in rows) == ["clean", "dirty"]
    assert [bool(r["photo"]) for r in rows if r["status"] == "dirty"] == [True]
    assert [f.suffix for f in (tmp_path / "outbox").iterdir()] == [".refused"]
