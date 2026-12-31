"use client";

import { useEffect, useState } from "react";
import Status from "./Status";

type Reading = {
  id: number;
  panel_id: string;
  status: "clean" | "dirty";
  confidence: number;
  captured_at: string;
  check_by_eye: boolean;
  photo: string | null;
};
type Day = { day: string; clean: number; dirty: number };
type Overview = {
  panels: Reading[];
  clean: number;
  dirty: number;
  last_received: string | null;
  online: boolean;
  per_day: Day[];
  has_demo: boolean;
};

const REFRESH_MS = 5000;
const time = (moment: string) =>
  new Date(moment).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
const dayName = (day: string) =>
  new Date(`${day}T00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short" });
const percent = (part: number) => `${Math.floor(part * 1000) / 10}%`;
const word = (status: Reading["status"]) => (status === "clean" ? "Clean" : "Dirty");

async function read<T>(address: string): Promise<T> {
  const answer = await fetch(address, { cache: "no-store" });
  if (!answer.ok) throw new Error(String(answer.status));
  return answer.json();
}

export default function LivePanels() {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [recent, setRecent] = useState<Reading[]>([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    async function refresh() {
      try {
        const [now, rows] = await Promise.all([
          read<Overview>(`/api/overview?offset=${-new Date().getTimezoneOffset()}`),
          read<Reading[]>("/api/readings?limit=8"),
        ]);
        if (stopped) return;
        setOverview(now);
        setRecent(rows);
        setFailed(false);
      } catch {
        if (!stopped) setFailed(true);
      }
      if (!stopped) timer = setTimeout(refresh, REFRESH_MS);
    }
    refresh();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  return (
    <section id="panels" className="border-t border-line py-14">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <h2 className="text-2xl font-semibold">Panels now</h2>
        {overview?.last_received && !failed && (
          <p className="text-sm text-quiet">
            <span aria-hidden className={`mr-2 inline-block size-2 rounded-full ${overview.online ? "bg-clean" : "bg-repair"}`} />
            Raspberry Pi {overview.online ? "online" : "offline"}, last result {time(overview.last_received)}
          </p>
        )}
      </div>

      {failed && (
        <p role="alert" className="mt-6 rounded-lg border border-dirty px-4 py-3">
          {overview
            ? "The panel server does not answer, so what you see may be old. Trying again."
            : "The panel server does not answer. Start solar-monitor, and the panels appear here by themselves."}
        </p>
      )}
      {!overview && !failed && <p className="mt-6 text-quiet">Loading the panels.</p>}
      {overview && overview.panels.length === 0 && (
        <p className="mt-6 text-quiet">No readings yet. Panels appear here when the Raspberry Pi sends its first result.</p>
      )}
      {overview && overview.panels.length > 0 && <Results overview={overview} recent={recent} />}
    </section>
  );
}

function Results({ overview, recent }: { overview: Overview; recent: Reading[] }) {
  return (
    <>
      {overview.has_demo && (
        <p className="mt-6 rounded-lg border border-dirty px-4 py-3">
          Showing demo data. These readings are made up, not from real panels.
        </p>
      )}

      <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-xl border border-line bg-card">
        {[["Panels", overview.panels.length], ["Clean", overview.clean], ["Need cleaning", overview.dirty]].map(
          ([label, value]) => (
            <div key={label} className="px-4 py-5 sm:px-6">
              <dt className="text-sm text-quiet">{label}</dt>
              <dd className="mt-1 text-3xl font-semibold">{value}</dd>
            </div>
          ),
        )}
      </dl>

      <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {overview.panels.map((panel) => (
          <li key={panel.panel_id} className="overflow-hidden rounded-xl border border-line bg-card">
            {panel.photo ? (
              // eslint-disable-next-line @next/next/no-img-element -- already resized by the panel server
              <img src={panel.photo} alt={`Latest photo of ${panel.panel_id}`} className="aspect-[16/10] w-full object-cover" />
            ) : (
              <div className="grid aspect-[16/10] place-items-center bg-line/40 text-quiet">No photo</div>
            )}
            <div className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold break-words">{panel.panel_id}</h3>
                <Status level={panel.status} text={word(panel.status)} />
              </div>
              <p className="mt-2 text-sm text-quiet">
                {percent(panel.confidence)} sure, {time(panel.captured_at)}
              </p>
              {panel.check_by_eye && <p className="mt-2 text-sm">The model is not sure. Check this panel by eye.</p>}
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <DayChart days={overview.per_day} />
        <div className="min-w-0 rounded-xl border border-line bg-card p-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-semibold">Latest checks</h3>
            <a href="/readings.csv" className="py-1 text-sm text-brand hover:underline">Download all as CSV</a>
          </div>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="text-quiet">
                <tr>{["Time", "Panel", "Result", "Sure"].map((name) => <th key={name} className="py-2 pr-4 font-medium">{name}</th>)}</tr>
              </thead>
              <tbody>
                {recent.map((row) => (
                  <tr key={row.id} className="border-t border-line">
                    <td className="py-2 pr-4">{time(row.captured_at)}</td>
                    <td className="py-2 pr-4">{row.panel_id}</td>
                    <td className="py-2 pr-4"><Status level={row.status} text={word(row.status)} /></td>
                    <td className="py-2">{percent(row.confidence)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

function DayChart({ days }: { days: Day[] }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const most = Math.max(...days.map((day) => day.clean + day.dirty), 1);
  const shown = days[chosen ?? days.length - 1];
  return (
    <div className="flex min-w-0 flex-col rounded-xl border border-line bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-semibold">Checks in the last 14 days</h3>
        <p className="flex gap-4 text-sm text-quiet">
          <span><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-sm bg-clean" />Clean</span>
          <span><span aria-hidden className="mr-1.5 inline-block size-2.5 rounded-sm bg-dirty" />Dirty</span>
        </p>
      </div>
      <div className="mt-5 flex min-h-48 flex-1 border-b border-line" onMouseLeave={() => setChosen(null)}>
        {days.map((day, index) => (
          <button
            key={day.day}
            type="button"
            aria-label={`${dayName(day.day)}: ${day.clean} clean, ${day.dirty} dirty`}
            onMouseEnter={() => setChosen(index)}
            onFocus={() => setChosen(index)}
            onClick={() => setChosen(index)}
            className={`flex flex-1 flex-col items-center justify-end gap-0.5 rounded-t ${chosen === index ? "bg-white/5" : ""}`}
          >
            {day.dirty > 0 && <span className="w-3/5 max-w-6 rounded-t bg-dirty" style={{ height: `${(day.dirty / most) * 96}%` }} />}
            {day.clean > 0 && (
              <span className={`w-3/5 max-w-6 bg-clean ${day.dirty ? "" : "rounded-t"}`} style={{ height: `${(day.clean / most) * 96}%` }} />
            )}
          </button>
        ))}
      </div>
      <div className="mt-2 flex justify-between text-xs text-quiet">
        <span>{dayName(days[0].day)}</span>
        <span>{dayName(days[days.length - 1].day)}</span>
      </div>
      <p className="mt-3 text-sm" aria-live="polite">
        {dayName(shown.day)}: {shown.clean} clean, {shown.dirty} dirty
      </p>
    </div>
  );
}
