import test from "node:test";
import assert from "node:assert/strict";
import {
  parseISO as p,
  addDays,
  classify,
  summarize,
  monthBounds,
  shiftValid,
  shiftStatus,
  SIX_MONTHS,
  SIX_HOURS,
  SHIFT_PRESETS,
} from "../assets/calendar.mjs";
import { buildICS, nextWork } from "../assets/extras.mjs";
test("six-day January 1–8 = 4; Jan4,5,6,8", () => {
  const r = summarize(p("2027-01-01"), p("2027-01-08"), "six");
  assert.equal(r.min, 4);
  assert.equal(r.max, 4);
  assert.equal(r.sixHours, 28);
  for (const d of [4, 5, 6, 8]) assert.equal(classify(p("2027-01-0" + d), "six").kind, "work");
});
test("six-day official aggregate 299 workdays and 1993h; only Sunday transfers", () => {
  const r = summarize(p("2027-01-01"), p("2027-12-31"), "six");
  assert.equal(r.min, 299);
  assert.equal(r.max, 299);
  assert.equal(r.sixHours, 1993);
  assert.equal(r.unknown, 0);
  assert.equal(r.transfer, 2);
  for (const d of ["2027-03-24", "2027-05-10"])
    assert.equal(classify(p(d), "six").kind, "transfer");
  for (const d of [
    "2027-01-04",
    "2027-05-03",
    "2027-07-03",
    "2027-07-05",
    "2027-12-11",
    "2027-12-17",
  ])
    assert.equal(classify(p(d), "six").kind, "work");
});
test("six monthly derived totals", () => {
  for (let m = 0; m < 12; m++) {
    const [a, b] = monthBounds(2027, m),
      r = summarize(a, b, "six");
    assert.equal(r.min, SIX_MONTHS[m]);
    assert.equal(r.sixHours, SIX_HOURS[m]);
  }
});
test("six-day calendar ICS exact Jan work events; countdown Jan4", () => {
  const r = buildICS(p("2027-01-01"), p("2027-01-08"), "six");
  assert.equal(r.count, 4);
  for (const d of [4, 5, 6, 8]) assert.ok(r.text.includes("DTSTART;VALUE=DATE:2027010" + d));
  assert.equal(nextWork("2027-01-01", "six").date, "2027-01-04");
  assert.throws(() => buildICS(p("2028-01-01"), p("2028-01-02"), "six"));
});
test("all 9 cycles across leap and year boundary, both phases", () => {
  assert.deepEqual(SHIFT_PRESETS, [2, 14, 15, 21, 22, 28, 29, 30, 31]);
  for (const n of SHIFT_PRESETS)
    for (const anchor of ["2027-12-28", "2028-02-29"])
      for (const phase of ["work", "off"]) {
        const c = { anchor, on: n, off: n, phase };
        const a = p(anchor);
        assert.ok(shiftValid(c));
        assert.equal(shiftStatus(a, c), phase);
        assert.equal(shiftStatus(addDays(a, n - 1), c), phase);
        assert.notEqual(shiftStatus(addDays(a, n), c), phase);
        assert.equal(shiftStatus(addDays(a, n * 2), c), phase);
        assert.notEqual(shiftStatus(addDays(a, -1), c), phase);
        assert.equal(summarize(a, addDays(a, 2 * n - 1), "shift", c).work, n);
      }
});
test("custom unequal 3/5 phase; holidays independent", () => {
  const c = { anchor: "2027-01-01", on: 3, off: 5, phase: "off" };
  assert.equal(shiftStatus(p(c.anchor), c), "off");
  assert.equal(shiftStatus(p("2027-01-05"), c), "off");
  assert.equal(shiftStatus(p("2027-01-06"), c), "work");
  assert.equal(classify(p("2027-01-07"), "shift", c).kind, "work");
  assert.equal(shiftStatus(p("2026-12-31"), c), "work");
  assert.equal(shiftValid({ ...c, phase: "garbage" }), false);
});
