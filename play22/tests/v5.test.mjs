import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseISO as p,
  monthBounds,
  officialNorm,
  YEAR_BALANCES,
  asOf,
  versionUpsert,
  summarizeTimeline,
  classify,
  summarize,
  scheduledDailyHours,
  indexedRate,
  payEstimate,
} from "../assets/calendar.mjs";
import { buildICSHistory, nextWorkTimeline } from "../assets/extras.mjs";
const x = JSON.parse(readFileSync(new URL("./history-official-extract.json", import.meta.url)));
test("192 exact month × schedule × norm cells, annual sums and date model 2024–27", () => {
  for (const y of [2024, 2025, 2026, 2027])
    for (const [mode, week, i] of [
      ["std", 40, 2],
      ["six", 40, 4],
      ["std", 36, 6],
      ["six", 36, 8],
    ]) {
      let d = 0,
        h = 0;
      for (let m = 0; m < 12; m++) {
        const v = officialNorm(m, mode, week, y),
          r = x[y].months[m];
        assert.equal(v.days, r[i]);
        assert.equal(v.hours, r[i + 1]);
        d += v.days;
        h += Math.round(v.hours * 100);
        const [a, b] = monthBounds(y, m),
          s = summarize(a, b, mode);
        assert.equal(s.min, v.days);
        assert.equal(s.max, v.days);
        if (y !== 2027 && week === 40 && mode === "six") assert.equal(s.sixHours, v.hours);
      }
      assert.equal(d, x[y].annual[i]);
      assert.equal(h / 100, x[y].annual[i + 1]);
    }
  assert.equal(officialNorm(0, "std", 40, 2028), null);
});
test("historical special and transferred working dates, Constitution transition not retroactive", () => {
  assert.equal(classify(p("2024-05-04"), "std").kind, "work");
  assert.equal(classify(p("2024-05-08"), "std").kind, "transfer");
  assert.equal(classify(p("2025-01-03"), "six").kind, "transfer");
  assert.equal(classify(p("2025-01-05"), "six").kind, "work");
  assert.equal(classify(p("2024-08-30"), "std").kind, "holiday");
  assert.equal(classify(p("2025-08-30"), "std").kind, "holiday");
  assert.equal(classify(p("2026-03-15"), "std").kind, "off");
  assert.equal(classify(p("2026-08-30"), "std").kind, "off");
  assert.equal(classify(p("2027-03-15"), "std").kind, "holiday");
});
const shift = {
  mode: "shift",
  anchor: "2024-01-01",
  on: 22,
  off: 22,
  phase: "work",
  hours: 12,
  week: 40,
  travelOut: 0,
  travelBack: 0,
};
test("effective histories separate, ordered and immutable; duplicates/history edits require confirmation", () => {
  let a = versionUpsert([], "2024-01", shift);
  const v = { ...shift, on: 15, off: 15, anchor: "2025-01-01" };
  a = versionUpsert(a, "2025-01", v);
  assert.equal(asOf(a, "2024-12").value.on, 22);
  assert.equal(asOf(a, "2025-01").value.on, 15);
  const copy = asOf(a, "2024-01");
  copy.value.on = 9;
  assert.equal(asOf(a, "2024-01").value.on, 22);
  assert.throws(() => versionUpsert(a, "2024-01", v));
  assert.throws(() => versionUpsert(a, "2024-06", v));
  let b = versionUpsert(a, "2024-06", v, true);
  assert.equal(b.length, 3);
  assert.equal(a.length, 2);
  assert.equal(asOf(b, "2023-12"), null);
});
test("cross-year timeline and history ICS no invented days; no past overwrite", () => {
  let a = versionUpsert([], "2024-01", { ...shift, on: 2, off: 2 });
  a = versionUpsert(a, "2025-01", { ...shift, anchor: "2025-01-01", on: 3, off: 2 });
  const r = summarizeTimeline(p("2024-12-31"), p("2025-01-05"), a, "2024-01");
  assert.equal(r.days, 6);
  assert.equal(r.min, 4);
  assert.equal(r.unavailable, 0);
  const e = buildICSHistory(p("2024-12-31"), p("2025-01-05"), a, "2024-01");
  assert.equal(e.count, r.min);
  assert.ok(e.text.includes("DTSTART;VALUE=DATE:20250101"));
  assert.equal(summarizeTimeline(p("2023-12-31"), p("2024-01-02"), a, "2024-01").unavailable, 1);
  assert.equal(nextWorkTimeline("2023-12-31", a, "2024-01").date, "2024-01-01");
});
test("hourly before Jan2025 salary after, third version 2026 and re-index base", () => {
  let a = versionUpsert([], "2024-01", { kind: "hour", rate: 2000 });
  a = versionUpsert(a, "2025-01", { kind: "salary", rate: 588000, indexBase: "2025-01" });
  a = versionUpsert(a, "2026-07", { kind: "salary", rate: 600000, indexBase: "2026-07" });
  assert.equal(payEstimate({ ...asOf(a, "2024-12").value, hours: 176 }).total, 352000);
  assert.equal(payEstimate({ ...asOf(a, "2025-01").value, hours: 0 }).total, 588000);
  const v = asOf(a, "2026-12").value;
  assert.equal(indexedRate(v.rate, true, 5, v.indexBase, 2026, 11).rate, 600000);
  assert.equal(indexedRate(v.rate, true, 5, v.indexBase, 2027, 6).rate, 630000);
});
