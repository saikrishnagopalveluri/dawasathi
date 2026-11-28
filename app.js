import { I18N } from "./data.js";
import { parsePrescription, checkInteractions, schedule } from "./logic.js";

const $ = (id) => document.getElementById(id);
const chat = $("chat");
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } },
};
const today = new Date().toISOString().slice(0, 10);
let lang = store.get("ds-lang", "en");
let meds = [];
let rxText = "";
let taken = store.get("ds-taken-" + today, {});

const SAMPLE_TEXT = `Tab Glycomet 500 mg 1-0-1 after food x 30 days
Tab Telma 40 mg 1-0-0 x 30 days
Tab Ecosprin 75 mg 0-0-1 after food
Tab Clopilet 75 mg 0-0-1 x 30 days
Cap Omez 20 mg 1-0-1 before food x 14 days
Tab Dolo 650 mg SOS for fever`;

// ---------- theme + language ----------
const theme = store.get("ds-theme", null);
if (theme) document.documentElement.dataset.theme = theme;
$("theme").onclick = () => {
  const dark = document.documentElement.dataset.theme === "dark" ||
    (!document.documentElement.dataset.theme && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "light" : "dark";
  store.set("ds-theme", document.documentElement.dataset.theme);
};
$("lang").value = lang;
$("lang").onchange = (e) => { lang = e.target.value; store.set("ds-lang", lang); render(); };

// ---------- chat helpers ----------
function say(html, who = "bot", cls = "") {
  const div = document.createElement("div");
  div.className = `msg ${who} ${cls}`;
  div.innerHTML = html;
  chat.appendChild(div);
  chat.scrollTop = chat.scrollHeight;
  return div;
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
function speak(text) {
  if (!("speechSynthesis" in window)) return;
  const u = new SpeechSynthesisUtterance(text);
  u.lang = { en: "en-IN", hi: "hi-IN", te: "te-IN" }[lang];
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}

// ---------- OCR ----------
async function loadTesseract() {
  if (window.Tesseract) return window.Tesseract;
  await new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js";
    s.onload = res; s.onerror = rej;
    document.head.appendChild(s);
  });
  return window.Tesseract;
}

async function readImage(src, fallbackText) {
  $("status").textContent = "reading…";
  const prog = say("Reading your prescription… 0%");
  let text = "";
  try {
    const T = await loadTesseract();
    const res = await T.recognize(src, "eng", {
      logger: (m) => { if (m.status === "recognizing text") prog.textContent = `Reading your prescription… ${Math.round(m.progress * 100)}%`; },
    });
    text = res.data.text;
  } catch {
    text = "";
  }
  prog.remove();
  $("status").textContent = "online";
  let found = parsePrescription(text);
  if (found.length < 2 && fallbackText) {
    say("I couldn't read every line clearly, so I'm using the typed text of this sample.", "bot");
    text = fallbackText;
    found = parsePrescription(text);
  }
  handle(text, found);
}

// ---------- main flow ----------
function slotWords(m) {
  const t = I18N[lang].times;
  if (m.sos) return "only when needed";
  return ["m", "a", "n"].filter((_, i) => m.pattern[i]).map((s) => t[s]).join(", ");
}

async function handle(text, found) {
  rxText = text;
  if (!found.length) {
    say("I couldn't find any medicine names I know. Please type the prescription, one medicine per line.", "bot");
    $("typebox").hidden = false;
    return;
  }
  await wait(300);
  const list = found.map((m, i) =>
    `${i + 1}. <b>${esc(m.brand)}</b> (${esc(m.generic)}) ${esc(m.strength)} · ${slotWords(m)}${m.food ? " · " + m.food : ""}${m.days ? " · " + m.days + " days" : ""}${m.guessed ? " ⚠ timing unclear" : ""}`).join("\n");
  const b = say(`I found ${found.length} medicines:\n${list}\n\nIs this correct?`, "bot");
  const acts = document.createElement("div");
  acts.className = "acts";
  acts.innerHTML = `<button class="chip" data-a="yes">Yes, correct</button><button class="chip" data-a="fix">Fix something</button>`;
  b.appendChild(acts);
  acts.onclick = async (e) => {
    const a = e.target.dataset.a;
    if (!a) return;
    acts.remove();
    if (a === "fix") {
      say("Fix something", "me");
      $("typebox").hidden = false;
      $("rxtext").value = text.trim();
      say("Edit the text below and press Read this. I'll only change what you correct.", "bot");
      return;
    }
    say("Yes, correct", "me");
    meds = found;
    store.set("ds-meds", meds);
    render();
    await wait(400);
    const flags = checkInteractions(meds);
    if (flags.length) {
      for (const f of flags) {
        const L = I18N[lang];
        say(`<b>${f.sev === "high" ? "⚠ Important" : "Check"}: ${esc(f.a.brand)} + ${esc(f.b.brand)}</b>\n${esc(f.why)}\n${f.sev === "high" ? L.warnHigh : L.warnCheck}`, "bot", "flag" + (f.sev === "high" ? " high" : ""));
        await wait(350);
      }
    } else {
      say("No risky combinations found in my demo list. Still keep your doctor informed of all medicines.", "bot");
    }
    await wait(500);
    remind();
  };
}

function nextSlot() {
  const h = new Date().getHours();
  return h < 11 ? "m" : h < 16 ? "a" : "n";
}

function remind() {
  const s = schedule(meds);
  let slot = nextSlot();
  if (!s[slot].length) slot = ["m", "a", "n"].find((x) => s[x].length) || "m";
  const L = I18N[lang];
  const items = s[slot];
  if (!items.length) return;
  const txt = items.map((m) => L.remind(L.times[slot], m.brand, m.strength || "1 tablet")).join("\n");
  const b = say(`🔔 ${esc(txt)}`, "bot");
  const acts = document.createElement("div");
  acts.className = "acts";
  acts.innerHTML = `<button class="chip" data-a="taken">1 · Taken</button><button class="chip" data-a="hear">🔊 Hear it</button>`;
  b.appendChild(acts);
  acts.onclick = (e) => {
    const a = e.target.dataset.a;
    if (a === "hear") return speak(txt);
    if (a === "taken") {
      acts.remove();
      say("1", "me");
      items.forEach((m) => mark(m.brand + "|" + slot, true));
      say(L.taken, "bot");
    }
  };
}

function mark(key, val) {
  taken[key] = val ? new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : undefined;
  if (!val) delete taken[key];
  store.set("ds-taken-" + today, taken);
  render();
}

// ---------- side panels ----------
function render() {
  const L = I18N[lang];
  const s = schedule(meds);
  $("planempty").hidden = meds.length > 0;
  $("plan").innerHTML = meds.length ? ["m", "a", "n"].map((slot) => `
    <div class="slot"><h3>${L.times[slot]}</h3>${s[slot].length ? s[slot].map((m) => {
      const k = m.brand + "|" + slot;
      return `<div class="dose"><div><b>${esc(m.brand)}</b> ${esc(m.strength)}<small>${esc(m.generic)}${m.food ? " · " + m.food : ""}</small></div>
        <button class="tick ${taken[k] ? "done" : ""}" data-k="${esc(k)}" aria-label="Mark ${esc(m.brand)} ${L.times[slot]} as taken">✓</button></div>`;
    }).join("") : `<p class="muted">Nothing</p>`}</div>`).join("") : "";
  const sos = meds.filter((m) => m.sos);
  if (sos.length) $("plan").insertAdjacentHTML("beforeend", `<p class="extra" style="grid-column:1/-1">Only when needed: ${sos.map((m) => esc(m.brand)).join(", ")}</p>`);
  $("plan").querySelectorAll(".tick").forEach((b) => (b.onclick = () => mark(b.dataset.k, !taken[b.dataset.k])));

  const flags = checkInteractions(meds);
  $("flags").innerHTML = !meds.length ? `<p class="muted">No medicines yet.</p>` : flags.length ? flags.map((f) =>
    `<div class="fl ${f.sev === "high" ? "high" : ""}"><b>${f.sev === "high" ? "Important" : "Check"}: ${esc(f.a.brand)} + ${esc(f.b.brand)}</b>${esc(f.why)}</div>`).join("") +
    `<p class="muted">${L.warnCheck}</p>` : `<p class="muted">No risky combinations in the demo list.</p>`;

  const total = ["m", "a", "n"].reduce((n, x) => n + s[x].length, 0);
  const done = Object.keys(taken).filter((k) => meds.some((m) => k.startsWith(m.brand + "|"))).length;
  $("bar").style.width = total ? `${Math.round((done / total) * 100)}%` : "0";
  $("adh").textContent = `Doses marked taken today: ${done} of ${total}`;
  $("log").innerHTML = Object.entries(taken).filter(([k]) => meds.some((m) => k.startsWith(m.brand + "|"))).map(([k, t]) => {
    const [b, sl] = k.split("|");
    return `<li>✓ ${esc(b)}, ${L.times[sl]} dose, marked at ${t}</li>`;
  }).join("");
}

// ---------- inputs ----------
$("sample").onclick = () => {
  say(`<img src="sample-rx.png" alt="Sample printed prescription (demo, not a real patient)">`, "me");
  readImage("sample-rx.png", SAMPLE_TEXT);
};
$("file").onchange = (e) => {
  const f = e.target.files[0];
  if (!f) return;
  const url = URL.createObjectURL(f);
  say(`<img src="${url}" alt="Your prescription photo">`, "me");
  readImage(url, null);
};
$("type").onclick = () => { $("typebox").hidden = !$("typebox").hidden; };
$("rxgo").onclick = () => {
  const t = $("rxtext").value;
  if (!t.trim()) return;
  say(esc(t), "me");
  $("typebox").hidden = true;
  handle(t, parsePrescription(t));
};

// ---------- start ----------
meds = store.get("ds-meds", []);
say("Namaste! I'm DawaSathi. Send a photo of a prescription (or try the sample) and I'll make a simple medicine plan, check for risky combinations, and remind you in English, हिन्दी or తెలుగు.");
render();
