"use client";

import { useState } from "react";
import Status, { type Level } from "./Status";

type Detection = { name: string; confidence: number };
type Result = { level: Level; title: string; advice: string; confidence?: number; photo: string; all: Detection[] };

// The model also marks healthy panels, with this class
const HEALTHY = "Non Defective";
// These need a repair. Dust, bird droppings and snow can be cleaned off.
const NEEDS_REPAIR = ["Defective", "Physical Damage"];

// One photo can show many panels, so a defect on any of them comes before the healthy ones
function judge(all: Detection[], photo: string): Result {
  const best = all.find((found) => found.name !== HEALTHY) || all[0];
  if (!best) {
    return { level: "unknown", title: "No solar panel recognised", advice: "Try a sharper photo, taken closer to the panel.", photo, all };
  }
  const { name, confidence } = best;
  if (name === HEALTHY) return { level: "clean", title: "No defect found", advice: "Nothing to do.", confidence, photo, all };
  if (NEEDS_REPAIR.includes(name)) return { level: "repair", title: name, advice: "Have the panel checked for a repair.", confidence, photo, all };
  return { level: "dirty", title: name, advice: "Clean the panel.", confidence, photo, all };
}

/** Draws any photo the browser can show as a JPEG, which is what the PDF needs. */
async function asJpeg(address: string) {
  const photo = new Image();
  photo.src = address;
  await photo.decode();
  const canvas = document.createElement("canvas");
  const scale = Math.min(1, 1600 / photo.naturalWidth);
  canvas.width = Math.round(photo.naturalWidth * scale);
  canvas.height = Math.round(photo.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(photo, 0, 0, canvas.width, canvas.height);
  return { data: canvas.toDataURL("image/jpeg", 0.85), shape: canvas.height / canvas.width };
}

export default function Scanner() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  function choose(chosen: File | undefined) {
    if (!chosen || busy) return;
    if (preview) URL.revokeObjectURL(preview);
    setFile(chosen);
    setPreview(URL.createObjectURL(chosen));
    setResult(null);
    setProblem("");
  }

  async function scan() {
    if (!file) return;
    setBusy(true);
    setProblem("");
    try {
      const form = new FormData();
      form.append("image", file);
      const answer = await fetch("/detect", { method: "POST", body: form });
      const data = await answer.json().catch(() => null);
      if (answer.ok && data) setResult(judge(data.detections, data.image));
      else setProblem(data?.error || "The scan server does not answer. Please check that the backend is running.");
    } catch {
      setProblem("The scan did not work. Please check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function report() {
    if (!result) return;
    try {
      const { jsPDF } = await import("jspdf");
      const photo = await asJpeg(result.photo);
      const pdf = new jsPDF();
      pdf.setFontSize(20).text("Solar panel inspection report", 20, 24);
      pdf.setFontSize(11).text(`AeroVision AI, ${new Date().toLocaleString("en-GB")}`, 20, 32);
      const height = Math.min(120, 170 * photo.shape);
      pdf.addImage(photo.data, "JPEG", 20, 40, height / photo.shape, height);
      let line = 40 + height + 14;
      pdf.setFontSize(13);
      for (const text of [
        `Result: ${result.title}`,
        ...(result.confidence === undefined ? [] : [`Confidence: ${result.confidence}%`]),
        `Advice: ${result.advice}`,
      ]) {
        pdf.text(text, 20, line);
        line += 9;
      }
      pdf.setFontSize(10).text("Made by an AI model, which can be wrong. Check the panel before you order a repair.", 20, line + 4);
      pdf.save("solar-panel-report.pdf");
    } catch {
      setProblem("The report could not be made. Please scan the photo again.");
    }
  }

  const shown = result?.photo || preview;
  return (
    <section id="scan" className="border-t border-line py-14">
      <h2 className="text-2xl font-semibold">Scan a photo</h2>
      <p className="mt-2 max-w-2xl text-quiet">
        Upload a photo to look for dust, bird droppings, snow and damage. This uses a second model, separate from the one
        on the Raspberry Pi.
      </p>

      <div className="mt-8 grid gap-6 lg:grid-cols-[3fr_2fr]">
        <label
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            choose(event.dataTransfer.files[0]);
          }}
          className="grid min-h-72 cursor-pointer place-items-center overflow-hidden rounded-xl border border-dashed border-quiet/60 bg-card hover:border-brand has-focus-visible:border-brand"
        >
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(event) => choose(event.target.files?.[0])}
          />
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- a local preview, or a photo from the scan server
            <img src={shown} alt={result ? "Your photo with the results marked" : "The photo you chose"} className="max-h-[28rem] w-full object-contain" />
          ) : (
            <span className="p-6 text-center">
              <span className="block font-semibold">Choose a photo or drop it here</span>
              <span className="mt-1 block text-sm text-quiet">JPEG, PNG or WebP, at most 10 MB</span>
            </span>
          )}
        </label>

        <div className="flex flex-col rounded-xl border border-line bg-card p-6">
          <h3 className="font-semibold">Result</h3>
          <div aria-live="polite" className="mt-4 flex-1">
            {problem && <p role="alert" className="rounded-lg border border-repair px-4 py-3">{problem}</p>}
            {!problem && !result && (
              <p className="text-quiet">{busy ? "Looking at the photo." : file ? "Ready to scan." : "Choose a photo first."}</p>
            )}
            {!problem && result && (
              <>
                <p className="text-xl"><Status level={result.level} text={result.title} /></p>
                <p className="mt-2 text-quiet">{result.advice}</p>
                {result.all.length > 0 && (
                  <table className="mt-5 w-full text-left text-sm">
                    <thead className="text-quiet"><tr><th className="py-2 font-medium">Found in the photo</th><th className="py-2 text-right font-medium">Sure</th></tr></thead>
                    <tbody>
                      {result.all.map((found, index) => (
                        <tr key={index} className="border-t border-line"><td className="py-2">{found.name}</td><td className="py-2 text-right">{found.confidence}%</td></tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </>
            )}
          </div>
          <div className="mt-6 grid gap-3">
            <button type="button" onClick={scan} disabled={!file || busy} className="rounded-lg bg-brand px-5 py-3 font-semibold text-black hover:bg-[#ffca45] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? "Scanning" : "Scan photo"}
            </button>
            {result && (
              <button type="button" onClick={report} className="rounded-lg border border-line px-5 py-3 font-semibold hover:border-quiet">
                Download PDF report
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
