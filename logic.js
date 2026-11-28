import { BRANDS, RULES } from "./data.js";

const FREQ = {
  od: [1, 0, 0], bd: [1, 0, 1], tds: [1, 1, 1], tid: [1, 1, 1], hs: [0, 0, 1],
  "once daily": [1, 0, 0], "twice daily": [1, 0, 1], "thrice daily": [1, 1, 1], "at night": [0, 0, 1],
};

// Parse free text (OCR output or typed) into medicine lines.
export function parsePrescription(text) {
  const meds = [];
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (const raw of lines) {
    const line = raw.replace(/[|]/g, "1").replace(/\s+/g, " ");
    const lower = line.toLowerCase();
    const key = Object.keys(BRANDS).find((b) => new RegExp(`\\b${b}\\b`).test(lower));
    if (!key) continue;
    const info = BRANDS[key];
    const strength = (line.match(/\b\d+(\.\d+)?\s?(mg|mcg|g|iu)\b/i) || [""])[0];
    let pattern = null;
    const dash = line.match(/\b([01½])\s?[-–]\s?([01½])\s?[-–]\s?([01½])\b/);
    if (dash) pattern = dash.slice(1, 4).map((x) => (x === "0" ? 0 : 1));
    if (!pattern) {
      const f = Object.keys(FREQ).find((k) => new RegExp(`\\b${k}\\b`).test(lower));
      if (f) pattern = FREQ[f];
    }
    const sos = /\b(sos|prn|as needed|when needed)\b/.test(lower);
    if (sos) pattern = [0, 0, 0];
    const days = (lower.match(/(?:x|for)\s?(\d+)\s?(?:days|d)\b/) || [])[1];
    const food = /before food|empty stomach|\bac\b/.test(lower) ? "before food" : /after food|\bpc\b/.test(lower) ? "after food" : "";
    meds.push({
      brand: key.charAt(0).toUpperCase() + key.slice(1),
      generic: info.generic,
      cls: info.cls,
      strength,
      pattern: pattern || [1, 0, 0],
      guessed: !pattern,
      sos,
      days: days ? Number(days) : null,
      food,
      raw,
    });
  }
  return meds;
}

const has = (m, x) => m.generic === x || m.cls === x || m.cls.split("-").includes(x);

export function checkInteractions(meds) {
  const found = [];
  for (let i = 0; i < meds.length; i++) {
    for (let j = i + 1; j < meds.length; j++) {
      const p = meds[i], q = meds[j];
      if (p.generic === q.generic) {
        found.push({ sev: "check", dup: true, a: p, b: q, why: `Both contain ${p.generic}; taking both may double the dose.` });
        continue;
      }
      for (const r of RULES) {
        if ((has(p, r.a) && has(q, r.b)) || (has(p, r.b) && has(q, r.a))) {
          found.push({ sev: r.sev, a: p, b: q, why: r.why });
          break;
        }
      }
    }
  }
  return found;
}

export function schedule(meds) {
  const slots = { m: [], a: [], n: [] };
  meds.forEach((m) => ["m", "a", "n"].forEach((s, i) => m.pattern[i] && slots[s].push(m)));
  return slots;
}
