import { test } from "node:test";
import assert from "node:assert/strict";
import { parsePrescription, checkInteractions, schedule } from "../logic.js";

const RX = `Rx
1. Tab Glycomet 500 mg  1-0-1 after food x 30 days
2. Tab Telma 40 mg  1-0-0
3. Tab Ecosprin 75 mg  0-0-1 after food
4. Tab Clopilet 75 mg  0-0-1
5. Cap Omez 20 mg  BD before food x 14 days
6. Tab Dolo 650 mg  SOS
7. Tab Crocin 500 mg  TDS x 3 days`;

test("parses brands, strengths and dose patterns", () => {
  const m = parsePrescription(RX);
  assert.equal(m.length, 7);
  assert.deepEqual(m[0].pattern, [1, 0, 1]);
  assert.equal(m[0].generic, "Metformin");
  assert.equal(m[0].strength, "500 mg");
  assert.equal(m[0].days, 30);
  assert.equal(m[0].food, "after food");
  assert.deepEqual(m[4].pattern, [1, 0, 1]);
  assert.equal(m[4].food, "before food");
  assert.equal(m[5].sos, true); // SOS is not put on the daily schedule
  assert.deepEqual(m[5].pattern, [0, 0, 0]);
  assert.equal(parsePrescription("Thyronorm 50 mcg")[0].guessed, true);
});

test("flags clopidogrel+omeprazole and duplicate paracetamol, not aspirin+telmisartan", () => {
  const f = checkInteractions(parsePrescription(RX));
  const pairs = f.map((x) => [x.a.generic, x.b.generic].sort().join("+"));
  assert.ok(pairs.includes("Clopidogrel+Omeprazole"));
  assert.ok(pairs.includes("Paracetamol+Paracetamol"));
  assert.ok(!pairs.includes("Aspirin+Telmisartan"));
});

test("flags warfarin with aspirin and with ibuprofen as high", () => {
  const f = checkInteractions(parsePrescription("Warf 5 mg OD\nEcosprin 75 mg OD\nBrufen 400 mg BD"));
  assert.equal(f.filter((x) => x.sev === "high").length, 2);
});

test("schedule groups by time of day", () => {
  const s = schedule(parsePrescription(RX));
  assert.equal(s.m.length, 4);
  assert.equal(s.n.length, 5);
});

test("ignores lines without a known brand", () => {
  assert.equal(parsePrescription("Patient: demo\nDr. Example\nReview after 1 month").length, 0);
});
