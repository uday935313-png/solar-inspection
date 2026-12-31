# Solar Panel Inspection

Shows which solar panels are clean and which need cleaning. An RGB camera takes a photo, a Raspberry Pi
classifies it with a YOLO model, and a website shows the result for every panel.

![The monitor with demo data](docs/monitor.jpg)

*The screenshots show demo data, not real panels.*

```mermaid
flowchart LR
    A[RGB camera] --> B[Raspberry Pi<br>YOLO classification]
    B -->|clean or dirty, confidence, photo| C[Flask API]
    C --> D[(SQLite and photos)]
    D --> E[Website]
```

## What it does

- Shows the latest photo, result and confidence of every panel, and refreshes every 5 seconds
- Counts how many panels are clean now and how many need cleaning
- Shows the checks of the last 14 days, and a history with filters and a CSV download
- Marks results the model is not sure about, so that a person can look
- Shows when the Raspberry Pi has stopped sending
- Loses nothing when the network is down: the Pi keeps its readings and sends them later

## Status

| Part | State |
|---|---|
| Website and API ([`solar-monitor/`](solar-monitor)) | Working, 23 automated tests |
| Script that sends results from the Pi ([`send_reading.py`](solar-monitor/pi/send_reading.py)) | Working on a computer, not yet tried on a Raspberry Pi |
| Clean or dirty YOLO model, trained on 200+ photos in different light | Trained, not in this repository yet |
| Camera code for the Raspberry Pi | To be added |

## Run it

You need Python 3.11 or newer.

```bash
cd solar-monitor
python -m venv .venv
.venv\Scripts\activate          # Linux and Raspberry Pi: source .venv/bin/activate
pip install -r requirements.txt
python demo.py                  # optional: demo data to look at
python app.py
```

Open http://localhost:8020. How to connect the Raspberry Pi is in [`solar-monitor/README.md`](solar-monitor/README.md).

## Built with

Python, Flask, SQLite, Pillow, JavaScript, HTML and CSS, YOLO, Raspberry Pi

## Also in this repository

`app/` and `backend/` are an earlier design prototype of a drone inspection website (Next.js and Flask). Its drone
values and scan result on the page are samples. It is separate from the monitor.
