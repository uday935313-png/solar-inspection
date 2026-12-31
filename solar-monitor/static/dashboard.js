"use strict";
const $ = (id) => document.getElementById(id);
const REFRESH_MS = 5000;
const time = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });
const shortDay = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short" });

// Text is always set with textContent, so nothing a device sends can run as code
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function svg(tag, values) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [name, value] of Object.entries(values)) node.setAttribute(name, value);
  return node;
}
const percent = (number) => `${Math.floor(number * 1000) / 10}%`;
const dayName = (day) => { const [y, m, d] = day.split("-").map(Number); return shortDay.format(new Date(y, m - 1, d)); };

function state(status) {
  const line = make("span", "state");
  line.append(make("i", `mark ${status}`, status === "clean" ? "✓" : "!"), make("span", "", status === "clean" ? "Clean" : "Dirty"));
  return line;
}

function showPanels(panels) {
  $("panels").replaceChildren(...panels.map((panel) => {
    const card = make("article", "card panel");
    if (panel.photo) {
      const image = make("img");
      image.src = panel.photo;
      image.alt = `Latest photo of ${panel.panel_id}`;
      card.append(image);
    } else {
      card.append(make("div", "none", "No photo"));
    }
    const about = make("div", "about");
    about.append(make("h3", "", panel.panel_id), state(panel.status),
      make("p", "small", `${percent(panel.confidence)} sure, ${time.format(new Date(panel.captured_at))}`));
    if (panel.check_by_eye) about.append(make("span", "eye", "Not sure: check by eye"));
    card.append(about);
    return card;
  }));
}

function showChart(days) {
  const box = { width: Math.max($("chart").clientWidth, 260), height: 240, left: 36, right: 8, top: 12, bottom: 28 };
  const high = Math.max(...days.map((d) => d.clean + d.dirty), 1);
  const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000, 5000].find((s) => high / s <= 4) || Math.ceil(high / 4);
  const top = Math.ceil(high / step) * step;
  const bottom = box.height - box.bottom;
  const y = (value) => bottom - (value / top) * (bottom - box.top);
  const slot = (box.width - box.left - box.right) / days.length;
  const thick = Math.min(24, slot * 0.6);
  const every = Math.ceil(52 / slot);  // a day label needs about 52 pixels
  const picture = svg("svg", { viewBox: `0 0 ${box.width} ${box.height}`, role: "group", "aria-label": "Clean and dirty checks for each day" });
  for (let value = 0; value <= top; value += step) {
    picture.append(svg("line", { x1: box.left, x2: box.width - box.right, y1: y(value), y2: y(value), stroke: "#303030" }));
    const label = svg("text", { x: box.left - 8, y: y(value) + 4, "text-anchor": "end" });
    label.textContent = value;
    picture.append(label);
  }
  days.forEach((day, index) => {
    const x = box.left + slot * index + slot / 2 - thick / 2;
    const bar = (from, to, colour, last) => {
      const upper = y(to), lower = y(from) - (from > 0 ? 2 : 0);
      if (to <= from || lower <= upper) return;
      const r = last ? Math.min(4, lower - upper, thick / 2) : 0;
      picture.append(svg("path", { fill: colour, d: `M${x} ${lower}V${upper + r}q0 ${-r} ${r} ${-r}h${thick - 2 * r}q${r} 0 ${r} ${r}V${lower}z` }));
    };
    bar(0, day.clean, "var(--clean)", day.dirty === 0);
    bar(day.clean, day.clean + day.dirty, "var(--dirty)", true);
    if ((days.length - 1 - index) % every === 0) {
      const label = svg("text", { x: x + thick / 2, y: box.height - 8, "text-anchor": "middle" });
      label.textContent = dayName(day.day);
      picture.append(label);
    }
    const words = `${dayName(day.day)}\nClean: ${day.clean}\nDirty: ${day.dirty}`;
    const hit = svg("rect", { class: "hit", x: box.left + slot * index, y: box.top, width: slot, height: bottom - box.top, tabindex: 0, role: "img", "aria-label": words.replaceAll("\n", ", ") });
    const show = (left, topEdge) => {
      $("tip").textContent = words;
      $("tip").hidden = false;
      $("tip").style.left = `${Math.min(left + 12, innerWidth - $("tip").offsetWidth - 8)}px`;
      $("tip").style.top = `${topEdge + 12}px`;
    };
    hit.addEventListener("pointermove", (event) => show(event.clientX, event.clientY));
    hit.addEventListener("focus", () => { const at = hit.getBoundingClientRect(); show(at.left, at.top); });
    for (const name of ["pointerleave", "blur"]) hit.addEventListener(name, () => { $("tip").hidden = true; });
    picture.append(hit);
  });
  $("tip").hidden = true;
  $("chart").replaceChildren(picture);
  $("days").replaceChildren(...days.map((day) => {
    const row = make("tr");
    row.append(make("td", "", dayName(day.day)), make("td", "", day.clean), make("td", "", day.dirty));
    return row;
  }));
}

function showHistory(rows) {
  $("history").replaceChildren(...rows.map((reading) => {
    const row = make("tr");
    const result = make("td");
    result.append(state(reading.status));
    const photo = make("td");
    if (reading.photo) {
      const link = make("a", "", "Open");
      link.href = reading.photo;
      link.target = "_blank";
      link.rel = "noopener";
      link.setAttribute("aria-label", `Open the photo of ${reading.panel_id}`);
      photo.append(link);
    } else {
      photo.textContent = "None";
    }
    row.append(make("td", "", time.format(new Date(reading.captured_at))), make("td", "", reading.panel_id), result,
      make("td", "", percent(reading.confidence) + (reading.check_by_eye ? ", check by eye" : "")), photo);
    return row;
  }));
  $("nothing").hidden = rows.length > 0;
}

function showChoices(panels) {
  const names = panels.map((panel) => panel.panel_id);
  const known = [...$("panel").options].slice(1).map((option) => option.value);
  if (names.join("\n") === known.join("\n")) return;
  const chosen = $("panel").value;
  $("panel").replaceChildren(new Option("All", ""), ...names.map((name) => new Option(name, name)));
  $("panel").value = names.includes(chosen) ? chosen : "";
}

const seen = {};
function changed(name, data) {
  const text = JSON.stringify(data);
  if (seen[name] === text) return false;
  seen[name] = text;
  return true;
}
async function read(address) {
  const answer = await fetch(address, { cache: "no-store" });
  if (!answer.ok) throw new Error(answer.status);
  return answer.json();
}

let turn = 0;
let resizing;
async function refresh() {
  const mine = ++turn;
  try {
    const overview = await read(`/api/overview?offset=${-new Date().getTimezoneOffset()}`);
    if (mine !== turn) return;
    showChoices(overview.panels);
    const query = new URLSearchParams({ panel: $("panel").value, status: $("status").value });
    const rows = await read(`/api/readings?${query}`);
    if (mine !== turn) return;
    $("problem").hidden = true;
    $("empty").hidden = overview.panels.length > 0;
    $("content").hidden = overview.panels.length === 0;
    $("demo").hidden = !overview.has_demo;
    $("connection").className = `pill ${overview.online ? "on" : "off"}`;
    $("connection").textContent = overview.last_received
      ? `Raspberry Pi ${overview.online ? "online" : "offline"}, last result ${time.format(new Date(overview.last_received))}`
      : "Raspberry Pi has not sent anything yet";
    $("total").textContent = overview.panels.length;
    $("clean").textContent = overview.clean;
    $("dirty").textContent = overview.dirty;
    $("csv").href = `/readings.csv?${query}`;
    // Only redrawn when something is new, so focus and the tooltip stay in place
    if (changed("panels", overview.panels)) showPanels(overview.panels);
    if (changed("days", [overview.per_day, $("chart").clientWidth])) showChart(overview.per_day);
    if (changed("history", rows)) showHistory(rows);
  } catch {
    if (mine !== turn) return;
    $("problem").textContent = "The page cannot reach the server. What you see may be old. Trying again.";
    $("problem").hidden = false;
    $("connection").className = "pill off";
    $("connection").textContent = "No connection to the server";
  }
}
for (const id of ["panel", "status"]) $(id).addEventListener("change", refresh);
addEventListener("resize", () => { clearTimeout(resizing); resizing = setTimeout(refresh, 200); });
refresh();
setInterval(refresh, REFRESH_MS);
