import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  officialNorm,
  OFFICIAL_YEAR,
  parseISO as p,
  addDays,
  summarize,
  monthBounds,
  travelStatus,
  travelCounts,
  travelValid,
  shiftStatus,
  holidayCount,
  shiftHoursValid,
  hoursForShifts,
  payEstimate,
  classify,
} from "../assets/calendar.mjs";
const exact = JSON.parse(readFileSync(new URL("./official-balance-extract.json", import.meta.url)));
test("48 official month × schedule × norm entries match byte-identified XLS extraction, annual totals", () => {
  for (const [mode, week, idx] of [
    ["std", 40, 2],
    ["six", 40, 4],
    ["std", 36, 6],
    ["six", 36, 8],
  ]) {
    let days = 0,
      h = 0;
    for (let m = 0; m < 12; m++) {
      const x = officialNorm(m, mode, week),
        r = exact.months[m];
      assert.equal(x.days, r[idx]);
      assert.equal(x.hours, r[idx + 1]);
      assert.equal(x.statutoryHolidays, r[0] - r[1]);
      days += x.days;
      h += Math.round(x.hours * 100);
    }
    assert.equal(days, exact.annual[idx]);
    assert.equal(h / 100, exact.annual[idx + 1]);
  }
  assert.deepEqual(OFFICIAL_YEAR, exact.annual);
});
test("calendar monthly work/off/holiday partition; published transfers", () => {
  for (const mode of ["std", "six"])
    for (let m = 0; m < 12; m++) {
      const [a, b] = monthBounds(2027, m),
        r = summarize(a, b, mode),
        official = officialNorm(m, mode, 40);
      assert.equal(r.min, official.days);
      assert.equal(r.max, official.days);
      assert.equal(r.min + (r.minOff - r.holiday) + r.holiday, r.days);
      assert.equal(holidayCount(a, b), r.holiday);
    }
});
test("shift hours quarter-hour, zero shift, fractional and reject invalid", () => {
  assert.equal(hoursForShifts(22, 11.25), 247.5);
  assert.equal(hoursForShifts(0, 12), 0);
  for (const n of [0, -1, 24.25, NaN, 7.1]) assert.equal(shiftHoursValid(n), false);
});
test("travel across year boundary, no overlap, no added work hours; manual mark/suppress", () => {
  const c = {
    anchor: "2027-12-28",
    on: 3,
    off: 5,
    phase: "work",
    travelBack: 2,
    travelOut: 2,
    travelManual: {},
  };
  assert.ok(travelValid(c));
  const a = p(c.anchor);
  assert.equal(travelStatus(addDays(a, 2), c), "none");
  assert.equal(travelStatus(addDays(a, 3), c), "back");
  assert.equal(travelStatus(addDays(a, 4), c), "back");
  assert.equal(travelStatus(addDays(a, 5), c), "none");
  assert.equal(travelStatus(addDays(a, 6), c), "out");
  assert.equal(travelStatus(addDays(a, 7), c), "out");
  assert.equal(travelStatus(addDays(a, 8), c), "none");
  assert.deepEqual(travelCounts(a, addDays(a, 7), c), { out: 2, back: 2, total: 4 });
  c.travelManual["2028-01-02"] = "out";
  assert.equal(travelStatus(p("2028-01-02"), c), "out");
  c.travelManual["2027-12-31"] = "none";
  assert.equal(travelStatus(p("2027-12-31"), c), "none");
  c.travelManual["2027-12-28"] = "out";
  assert.equal(travelStatus(p("2027-12-28"), c), "none");
  assert.equal(summarize(a, addDays(a, 7), "shift", c).work, 3);
  assert.equal(travelValid({ ...c, travelOut: 4 }), false);
});
test("holiday remains alongside shift; no double-count", () => {
  const c = { anchor: "2027-01-01", on: 22, off: 22, phase: "work", travelOut: 1, travelBack: 1 };
  const r = classify(p(c.anchor), "shift", c);
  assert.equal(r.kind, "work");
  assert.equal(r.holiday, true);
  assert.equal(r.travel, "none");
  assert.equal(hoursForShifts(summarize(p(c.anchor), p("2027-01-08"), "shift", c).work, 12), 96);
});
const bonus = (type, value, enabled = true) => ({ name: "Доплата", type, value, enabled });
test("hourly example 437200 and percent base not cascade", () => {
  const r = payEstimate({
    kind: "hour",
    rate: 2000,
    hours: 176,
    addons: [bonus("percent", 10), bonus("fixed", 50000)],
  });
  assert.equal(r.base, 352000);
  assert.equal(r.total, 437200);
  assert.equal(
    payEstimate({
      kind: "hour",
      rate: 2000,
      hours: 176,
      addons: [bonus("percent", 10), bonus("percent", 10)],
    }).total,
    422400,
  );
});
test("fixed salary, optional prorate, zero, disabled, decimals, validation", () => {
  assert.equal(
    payEstimate({ kind: "salary", rate: 588000, hours: 0, addons: [bonus("percent", 10)] }).total,
    646800,
  );
  assert.equal(
    payEstimate({ kind: "salary", rate: 588000, hours: 72, norm: 144, prorate: true }).total,
    294000,
  );
  assert.equal(
    payEstimate({ kind: "hour", rate: 0, hours: 0, addons: [bonus("fixed", 100, false)] }).total,
    0,
  );
  assert.equal(
    payEstimate({ kind: "hour", rate: 10.15, hours: 1.5, addons: [bonus("percent", 10)] }).total,
    16.75,
  );
  for (const input of [
    { rate: -1, hours: 1 },
    { rate: 1, hours: -1 },
    { rate: 1, hours: NaN },
    { rate: 1, hours: 1, addons: [bonus("percent", -1)] },
  ])
    assert.throws(() => payEstimate({ kind: "hour", ...input }));
  assert.throws(() =>
    payEstimate({ kind: "salary", rate: 1000, hours: 160, norm: 144, prorate: true }),
  );
});
import { premiumCalc, scheduledDailyHours, workedHourValid } from "../assets/calendar.mjs";
const pp = {
  hoursMode: "schedule",
  holidayEnabled: true,
  restEnabled: true,
  weekendEnabled: false,
  multiplier: 1.5,
  compensation: "pay",
  worked: {},
};
test("12h holiday ×2000 ×0.5 =12000 extra; religious Jan7; no nonwork", () => {
  const c = {
    anchor: "2027-01-01",
    on: 22,
    off: 22,
    phase: "work",
    hours: 12,
    week: 40,
    travelOut: 0,
    travelBack: 0,
  };
  for (const d of ["2027-01-01", "2027-01-07"])
    assert.equal(premiumCalc(p(d), p(d), "shift", c, pp, 2000).extra, 12000);
  const off = { ...c, phase: "off" };
  assert.equal(premiumCalc(p("2027-01-01"), p("2027-01-01"), "shift", off, pp, 2000).extra, 0);
  assert.equal(
    premiumCalc(
      p("2027-01-01"),
      p("2027-01-01"),
      "std",
      c,
      { ...pp, worked: { "2027-01-01": 12 } },
      2000,
    ).extra,
    12000,
  );
});
test("normal rotation Saturday no premium by default; explicit contract only; overlapping holiday once", () => {
  const c = {
    anchor: "2027-01-01",
    on: 22,
    off: 22,
    phase: "work",
    hours: 12,
    week: 40,
    travelOut: 0,
    travelBack: 0,
  };
  const t = p("2027-01-09");
  assert.equal(premiumCalc(t, t, "shift", c, pp, 2000).extra, 0);
  assert.equal(premiumCalc(t, t, "shift", c, { ...pp, weekendEnabled: true }, 2000).extra, 12000);
  const h = p("2027-01-02"),
    r = premiumCalc(h, h, "shift", c, { ...pp, weekendEnabled: true }, 2000);
  assert.equal(r.extra, 12000);
  assert.equal(r.contract, 0);
  assert.equal(r.holiday, 12);
});
test("manual personal rest, actual zero, manual hours only date marks, travel excludes, rest compensation and working Saturday", () => {
  const c = {
    anchor: "2027-01-01",
    on: 22,
    off: 22,
    phase: "off",
    hours: 12,
    week: 40,
    travelOut: 1,
    travelBack: 1,
  };
  const t = p("2027-01-04"),
    d = { "2027-01-04": 12 },
    r = premiumCalc(t, t, "shift", c, { ...pp, worked: d }, 2000);
  assert.equal(r.rest, 12);
  assert.equal(r.extra, 12000);
  assert.equal(r.adjust, 12);
  const h = p("2027-01-07"),
    w = { ...c, phase: "work" };
  assert.equal(
    premiumCalc(h, h, "shift", w, { ...pp, worked: { "2027-01-07": 0 } }, 2000).extra,
    0,
  );
  assert.equal(premiumCalc(h, h, "shift", w, { ...pp, hoursMode: "manual" }, 2000).extra, 0);
  assert.equal(premiumCalc(h, h, "shift", w, { ...pp, compensation: "rest" }, 2000).extra, 0);
  const road = p("2027-01-01");
  assert.equal(
    premiumCalc(road, road, "shift", c, { ...pp, worked: { "2027-01-01": 12 } }, 2000).extra,
    0,
  );
  const u = p("2027-07-03");
  assert.equal(
    premiumCalc(u, u, "std", w, { ...pp, worked: { "2027-07-03": 8 } }, 2000).blocked,
    0,
  );
  assert.equal(scheduledDailyHours(u, "std", w), 8);
  assert.equal(workedHourValid(0), true);
});
import { indexedRate, deductionEstimate } from "../assets/calendar.mjs";
const deduct = (type, value, basis = "gross", enabled = true) => ({
  name: "Удержание",
  type,
  value,
  basis,
  enabled,
});
test("user-defined withholding 437200 ×10%, gross/base independent, fixed, disabled, zero and overgross rejected", () => {
  let r = deductionEstimate(437200, 352000, [deduct("percent", 10)]);
  assert.equal(r.total, 43720);
  assert.equal(r.net, 393480);
  r = deductionEstimate(437200, 352000, [
    deduct("percent", 10),
    deduct("percent", 5, "base"),
    deduct("fixed", 123.45),
    deduct("fixed", 500, "gross", false),
  ]);
  assert.equal(r.total, 61443.45);
  assert.equal(r.net, 375756.55);
  assert.equal(deductionEstimate(0, 0, []).net, 0);
  assert.equal(deductionEstimate(10.15, 10.15, [deduct("percent", 10)]).total, 1.02);
  assert.throws(() => deductionEstimate(100, 100, [deduct("fixed", 101)]));
  assert.throws(() => deductionEstimate(100, 100, [deduct("percent", -1)]));
});
test("annual indexation before, exact anniversary, after, compound, year rollover, disabled and invalid", () => {
  assert.deepEqual(indexedRate(588000, true, 5, "2026-12", 2027, 10), { rate: 588000, count: 0 });
  assert.deepEqual(indexedRate(588000, true, 5, "2026-12", 2027, 11), { rate: 617400, count: 1 });
  assert.deepEqual(indexedRate(588000, true, 5, "2026-12", 2028, 0), { rate: 617400, count: 1 });
  assert.deepEqual(indexedRate(588000, true, 5, "2026-12", 2028, 11), { rate: 648270, count: 2 });
  assert.deepEqual(indexedRate(588000, false, 5, "2026-12", 2028, 11), { rate: 588000, count: 0 });
  assert.deepEqual(indexedRate(0, true, 5, "2026-12", 2028, 11), { rate: 0, count: 2 });
  assert.throws(() => indexedRate(588000, true, -5, "2026-12", 2027, 11));
  assert.throws(() => indexedRate(588000, true, 5, "2026-13", 2027, 11));
});
