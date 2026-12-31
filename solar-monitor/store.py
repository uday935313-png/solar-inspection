"""Saves and reads panel readings. One SQLite file, plus a folder of photos."""
import sqlite3
from contextlib import closing
from datetime import datetime, timedelta, timezone
from pathlib import Path

SCHEMA = """
CREATE TABLE IF NOT EXISTS readings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    reading_id TEXT UNIQUE,
    panel_id TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('clean', 'dirty')),
    confidence REAL NOT NULL CHECK (confidence BETWEEN 0 AND 1),
    captured_at TEXT NOT NULL,
    received_at TEXT NOT NULL,
    photo TEXT,
    demo INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS by_panel ON readings (panel_id, captured_at);
CREATE INDEX IF NOT EXISTS by_time ON readings (captured_at);
"""


def to_text(moment: datetime) -> str:
    """UTC text in one fixed format, so that text order is time order."""
    return moment.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


class Store:
    def __init__(self, folder: Path):
        self.photos = Path(folder) / "photos"
        self.photos.mkdir(parents=True, exist_ok=True)
        self.path = Path(folder) / "readings.db"
        with closing(self._open()) as db:
            db.execute("PRAGMA journal_mode=WAL")
            db.executescript(SCHEMA)

    def _open(self) -> sqlite3.Connection:
        db = sqlite3.connect(self.path, timeout=10)
        db.row_factory = sqlite3.Row
        return db

    def _all(self, sql: str, values: tuple = ()) -> list[dict]:
        with closing(self._open()) as db:
            return [dict(row) for row in db.execute(sql, values)]

    def find(self, reading_id: str) -> dict | None:
        rows = self._all("SELECT * FROM readings WHERE reading_id = ?", (reading_id,))
        return rows[0] if rows else None

    def add(self, reading: dict) -> int | None:
        """Returns the new id, or None when this reading_id was saved before."""
        with closing(self._open()) as db, db:
            done = db.execute(
                "INSERT OR IGNORE INTO readings"
                " (reading_id, panel_id, status, confidence, captured_at, received_at, photo, demo)"
                " VALUES (:reading_id, :panel_id, :status, :confidence, :captured_at, :received_at, :photo, :demo)",
                reading,
            )
            return done.lastrowid if done.rowcount else None

    def latest_per_panel(self) -> list[dict]:
        return self._all(
            "SELECT * FROM (SELECT *, ROW_NUMBER() OVER"
            " (PARTITION BY panel_id ORDER BY captured_at DESC, id DESC) AS place FROM readings)"
            " WHERE place = 1 ORDER BY panel_id"
        )

    def history(self, panel: str | None, status: str | None, limit: int | None) -> list[dict]:
        sql, values = "SELECT * FROM readings WHERE 1=1", []
        if panel:
            sql += " AND panel_id = ?"
            values.append(panel)
        if status:
            sql += " AND status = ?"
            values.append(status)
        sql += " ORDER BY captured_at DESC, id DESC"
        if limit:
            sql += " LIMIT ?"
            values.append(limit)
        return self._all(sql, tuple(values))

    def per_day(self, days: int, offset_minutes: int, now: datetime) -> list[dict]:
        """Clean and dirty checks for each of the last days, in the viewer's own time zone."""
        shift = timedelta(minutes=offset_minutes)
        today = (now.astimezone(timezone.utc) + shift).date()
        first = today - timedelta(days=days - 1)
        start = datetime(first.year, first.month, first.day, tzinfo=timezone.utc) - shift
        rows = self._all(
            "SELECT date(captured_at, ?) AS day, SUM(status = 'clean') AS clean, SUM(status = 'dirty') AS dirty"
            " FROM readings WHERE captured_at >= ? GROUP BY day",
            (f"{offset_minutes:+d} minutes", to_text(start)),
        )
        found = {row["day"]: row for row in rows}
        out = []
        for number in range(days):
            day = (first + timedelta(days=number)).isoformat()
            row = found.get(day, {})
            out.append({"day": day, "clean": row.get("clean", 0), "dirty": row.get("dirty", 0)})
        return out

    def last_received(self) -> str | None:
        return self._all("SELECT MAX(received_at) AS last FROM readings")[0]["last"]

    def has_demo(self) -> bool:
        return bool(self._all("SELECT 1 FROM readings WHERE demo = 1 LIMIT 1"))

    def drop_old_photos(self, keep: int) -> None:
        with closing(self._open()) as db, db:
            old = db.execute(
                "SELECT id, photo FROM readings WHERE photo IS NOT NULL"
                " ORDER BY captured_at DESC, id DESC LIMIT -1 OFFSET ?", (keep,)
            ).fetchall()
            for row in old:
                (self.photos / row["photo"]).unlink(missing_ok=True)
                db.execute("UPDATE readings SET photo = NULL WHERE id = ?", (row["id"],))
