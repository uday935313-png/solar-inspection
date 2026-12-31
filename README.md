# AeroVision AI: solar panel inspection

An automated inspection system for photovoltaic panels, in development. An RGB camera and a Raspberry Pi classify each panel as clean or soiled on site, and a web dashboard reports panel condition, inspection history and model confidence.

![Panels on the website, with demo data](docs/panels.jpg)

*Demo data, not real panels.*

```mermaid
flowchart LR
    A[RGB camera] --> B[Raspberry Pi<br>YOLO: clean or dirty]
    B --> C[solar-monitor<br>Flask and SQLite]
    C --> D[Website<br>Next.js]
    E[Uploaded photo] --> D
    D <--> F[backend<br>Flask and YOLOv8]
```

## What it does

- **Panels now:** the latest photo, result and confidence of every panel, refreshed every 5 seconds
- **History:** checks of the last 14 days, the latest results and a CSV download
- **Scan a photo:** a second YOLO model looks for dust, bird droppings, snow and damage, and makes a PDF report
- **Honest about doubt:** results the model is not sure about ask a person to look
- **Works with a bad network:** the Raspberry Pi keeps its results and sends them later

![A scanned photo with the damage marked](docs/scan.jpg)

## Parts

| Folder | What it is | State |
|---|---|---|
| `app/` | Website (Next.js, TypeScript, Tailwind CSS) | Working |
| [`solar-monitor/`](solar-monitor) | Receives results from the Raspberry Pi and stores them | Working, 23 tests |
| [`solar-monitor/pi/`](solar-monitor/pi) | Script that sends results from the Pi | Tested on a computer, not yet on a Raspberry Pi |
| `backend/` | Scans uploaded photos with YOLOv8 | Working, 5 tests |

Still to be added: the camera code for the Raspberry Pi, and the clean or dirty model, trained on 200+ photos in
different light.

## Run it

You need Node.js 20 or newer and Python 3.11 or newer. Use one terminal for each part.

**1. Panel server**

```bash
cd solar-monitor
python -m venv .venv
.venv\Scripts\activate          # Linux and macOS: source .venv/bin/activate
pip install -r requirements.txt
python demo.py                  # optional: demo data to look at
python app.py
```

**2. Scan server**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

**3. Website**

```bash
npm install
npm run dev
```

Open http://localhost:3000. If the two Python servers run somewhere else, set `MONITOR_URL` and `SCANNER_URL` before you
start or build the website. How to connect the Raspberry Pi is in [`solar-monitor/README.md`](solar-monitor/README.md).

## Tests

Run `python -m pytest` in `solar-monitor` and in `backend` (there, `pip install pytest` first).
