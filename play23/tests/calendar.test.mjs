import test from "node:test";
import assert from "node:assert/strict";
import {
  parseISO,
  iso,
  addDays,
  monthBounds,
  monthGrid,
  classify,
  summarize,
  shiftStatus,
  shiftValid,
  OFFICIAL_MONTHS,
  DISPUTED,
} from "../assets/calendar.mjs";
const d = parseISO;
const cfg = { anchor: "2027-01-01", on: 2, off: 2 };
test("inclusive Jan 1–8 = 3 working days", () => {
  let r = summarize(d("2027-01-01"), d("2027-01-08"), "std", cfg);
  assert.equal(r.work, 3);
  assert.equal(r.days, 8);
  assert.equal(r.knownOff, 5);
  assert.equal(r.unknown, 0);
  assert.deepEqual(
    [5, 6, 8].map((x) => classify(d("2027-01-0" + x), "std", cfg).kind),
    ["work", "work", "work"],
  );
});
test("every correct ministry XLS monthly total and exceptions", () => {
  for (let m = 0; m < 12; m++) {
    let [a, b] = monthBounds(2027, m);
    let r = summarize(a, b, "std", cfg);
    assert.equal(r.max, OFFICIAL_MONTHS[m]);
    assert.equal(r.unknown, 0);
    assert.equal(r.min, OFFICIAL_MONTHS[m]);
    assert.equal(r.days, r.work + r.knownOff + r.unknown);
  }
});
test("annual published 247, 0 unknown; published aggregate 247", () => {
  let r = summarize(d("2027-01-01"), d("2027-12-31"), "std", cfg);
  assert.deepEqual([r.days, r.min, r.max, r.unknown], [365, 247, 247, 0]);
  assert.equal(
    OFFICIAL_MONTHS.reduce((a, b) => a + b),
    247,
  );
  assert.equal(247 * 8, 1976);
  assert.equal(Object.keys(DISPUTED).length, 0);
});
test("four published swap dates", () => {
  for (const x of ["2027-07-03", "2027-07-05", "2027-12-11", "2027-12-17"])
    assert.equal(
      classify(d(x), "std", cfg).kind,
      ["2027-07-03", "2027-12-11"].includes(x) ? "work" : "transfer",
    );
  assert.equal(summarize(d("2027-07-05"), d("2027-07-05"), "std", cfg).min, 0);
  assert.equal(summarize(d("2027-07-05"), d("2027-07-05"), "std", cfg).max, 0);
});
test("Constitution on March 15 not August 30; Kurban no extra transfer", () => {
  assert.equal(classify(d("2027-03-15"), "std", cfg).kind, "holiday");
  assert.equal(classify(d("2027-08-30"), "std", cfg).kind, "work");
  assert.equal(classify(d("2027-05-16"), "std", cfg).kind, "holiday");
  assert.equal(classify(d("2027-05-17"), "std", cfg).kind, "work");
});
test("confirmed transfers and special days", () => {
  for (const x of ["2027-01-04", "2027-03-24", "2027-05-03", "2027-05-10"])
    assert.equal(classify(d(x), "std", cfg).kind, "transfer");
  assert.equal(classify(d("2027-01-07"), "std", cfg).kind, "holiday");
});
test("shift 2/2 independent holidays, covers earlier anchor via positive mod", () => {
  assert.equal(shiftStatus(d("2026-12-31"), cfg), "off");
  assert.equal(shiftStatus(d("2026-12-29"), cfg), "work");
  assert.deepEqual(
    [1, 2, 3, 4, 5].map((x) => shiftStatus(d("2027-01-0" + x), cfg)),
    ["work", "work", "off", "off", "work"],
  );
  const v = classify(d("2027-01-01"), "shift", cfg);
  assert.equal(v.kind, "work");
  assert.equal(v.event, "Новый год");
  assert.equal(summarize(d("2027-01-01"), d("2027-01-08"), "shift", cfg).work, 4);
});
test("22/22 shift, anchored", () => {
  const c = { anchor: "2027-01-01", on: 22, off: 22 };
  assert.equal(summarize(d("2027-01-01"), d("2027-01-31"), "shift", c).work, 22);
  assert.equal(shiftStatus(d("2027-01-22"), c), "work");
  assert.equal(shiftStatus(d("2027-01-23"), c), "off");
  assert.equal(shiftStatus(d("2027-02-14"), c), "work");
});
test("leap dates and UTC month/year boundaries", () => {
  assert.equal(d("2027-02-29"), null);
  assert.notEqual(d("2028-02-29"), null);
  assert.equal(iso(addDays(d("2028-02-29"), 1)), "2028-03-01");
  assert.equal(iso(addDays(d("2027-12-31"), 1)), "2028-01-01");
  assert.equal(
    summarize(d("2028-02-28"), d("2028-03-01"), "shift", { anchor: "2028-02-28", on: 2, off: 2 })
      .work,
    2,
  );
  assert.equal(classify(d("2028-01-01"), "std", cfg).kind, "unknown");
});
test("no impossible dates, invalid shift or period", () => {
  assert.equal(d("2027-04-31"), null);
  assert.equal(d("2027-13-01"), null);
  assert.equal(d("2027-1-01"), null);
  assert.equal(shiftValid({ anchor: "2027-01-01", on: 0, off: 2 }), false);
  assert.throws(() => summarize(d("2027-03-01"), d("2027-01-01"), "std", cfg));
  assert.throws(() => shiftStatus(d("2027-01-01"), { anchor: "invalid", on: 2, off: 2 }));
});
test("month grid 7 columns with correct start and entries", () => {
  let g = monthGrid(2027, 0, "std", cfg);
  assert.equal(g.length % 7, 0);
  assert.equal(
    g.slice(0, 4).every((x) => x === null),
    true,
  );
  assert.equal(g[4].day, 1);
  assert.equal(g.filter(Boolean).length, 31);
  assert.equal(monthGrid(2028, 1, "shift", cfg).filter(Boolean).length, 29);
});

test("published pairs and partial range", () => {
  const a = summarize(d("2027-07-03"), d("2027-07-05"), "std", cfg);
  assert.deepEqual([a.min, a.max, a.minOff, a.maxOff, a.unknown], [1, 1, 2, 2, 0]);
  const b = summarize(d("2027-07-03"), d("2027-07-04"), "std", cfg);
  assert.deepEqual([b.min, b.max, b.minOff, b.maxOff, b.unknown], [1, 1, 1, 1, 0]);
  const c = summarize(d("2027-12-11"), d("2027-12-17"), "std", cfg);
  assert.deepEqual([c.min, c.max, c.unknown], [4, 4, 0]);
  assert.equal(classify(d("2027-07-03"), "shift", cfg).kind, shiftStatus(d("2027-07-03"), cfg));
});
