# Solar panel monitor

Receives clean or dirty results from a Raspberry Pi and shows them on a web page.

![History and chart with demo data](../docs/monitor-history.jpg)

## Set up the website

1. Install and start it as in the [main README](../README.md#run-it), part 1.
2. Copy `.env.example` to `.env` and put a long random key in `DEVICE_KEY`. Without a key, the website accepts no readings.
3. To let the Raspberry Pi reach it on the same network, start it with `HOST=0.0.0.0`
   (PowerShell: `$env:HOST="0.0.0.0"; python app.py`).

Anyone who can open the page can see the results and photos. Before you put it on the internet, use HTTPS and add a login.

## Connect the Raspberry Pi

Copy `pi/send_reading.py` next to your camera code, run `pip install requests`, and set two values:

```bash
export MONITOR_URL=http://192.168.1.10:8020   # the address of the website
export DEVICE_KEY=the-same-key-as-in-.env
```

Then, after the model has looked at a photo:

```python
from send_reading import send
from ultralytics import YOLO

model = YOLO("best.pt")  # the clean or dirty classification model

result = model("photo.jpg")[0]
status = result.names[result.probs.top1]        # the class names must be "clean" and "dirty"
send("Panel 1", status, float(result.probs.top1conf), "photo.jpg")
```

If the network is down, readings wait in `outbox/` and go out with the next one.

## API

`POST /api/readings` as a form, with the header `X-Device-Key`:

| Field | Needed | Value |
|---|---|---|
| `panel_id` | Yes | A name such as `Panel 1`, at most 40 characters |
| `status` | Yes | `clean` or `dirty` |
| `confidence` | Yes | 0 to 1 |
| `captured_at` | No | Date and time with a time zone. Now, when left out |
| `reading_id` | No | Your own unique id. The same id is saved only once |
| `photo` | No | JPEG, PNG or WebP, at most 8 MB |

| Address | Gives |
|---|---|
| `GET /api/overview` | Newest result of every panel, totals, checks for each day |
| `GET /api/readings?panel=&status=&limit=` | Readings, newest first |
| `GET /readings.csv` | All readings as CSV |

## Tests

```bash
python -m pytest
```

## Files

| File | Job |
|---|---|
| `app.py` | Web routes, and checks on everything that comes in |
| `store.py` | SQLite database and photos |
| `static/dashboard.js` | Draws the page and the chart |
| `pi/send_reading.py` | Runs on the Raspberry Pi and sends results |
| `demo.py` | Made-up readings, marked as demo data |
