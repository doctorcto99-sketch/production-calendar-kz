import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  parseISO as p,
  iso,
  addDays,
  monthBounds,
  classify,
  officialNorm,
  YEAR_BALANCES,
  SUPPORTED_YEARS,
  NORM_YEARS,
  summarize,
  versionUpsert,
  asOf,
  summarizeTimeline,
  premiumCalc,
  validateBackup,
} from "../assets/calendar.mjs";
import { buildICSHistory } from "../assets/extras.mjs";
const raw = JSON.parse(
  readFileSync(new URL("./history-official-extract-v6.json", import.meta.url)),
);
test("2020–2027 date and hour models all 384 month×norm cells; exact year totals", () => {
  for (const y of SUPPORTED_YEARS)
    for (const [mode, week, i] of [
      ["std", 40, 2],
      ["six", 40, 4],
      ["std", 36, 6],
      ["six", 36, 8],
    ]) {
      let days = 0,
        hours = 0;
      for (let m = 0; m < 12; m++) {
        const n = officialNorm(m, mode, week, y),
          r = raw[y].months[m];
        assert.equal(n.days, r[i]);
        assert.equal(n.hours, r[i + 1]);
        const [a, b] = monthBounds(y, m),
          z = summarize(a, b, mode);
        assert.equal(z.min, n.days);
        assert.equal(z.max, n.days);
        if (y !== 2027 && mode === "six" && week === 40) assert.equal(z.sixHours, n.hours);
        days += n.days;
        hours += Math.round(n.hours * 100);
      }
      assert.equal(days, raw[y].annual[i]);
      assert.equal(hours / 100, raw[y].annual[i + 1]);
    }
});
test("2015 published balance only; 1991–2014 and 2016–19 missing official dates", () => {
  assert.ok(NORM_YEARS.includes(2015));
  assert.ok(!SUPPORTED_YEARS.includes(2015));
  assert.equal(officialNorm(0, "std", 40, 2015).hours, 152);
  assert.equal(officialNorm(11, "six", 36, 2015).hours, 144);
  assert.equal(classify(p("2015-01-01"), "std").kind, "unknown");
  for (const y of [1991, 2000, 2014, 2016, 2019, 2028])
    assert.equal(officialNorm(0, "std", 40, y), null);
});
test("1991 date, 2000 leap, 1900 invalid leap, historic personal shift cross 2019–20", () => {
  assert.equal(iso(p("1991-01-01")), "1991-01-01");
  assert.equal(iso(addDays(p("2000-02-28"), 1)), "2000-02-29");
  assert.equal(p("1991-02-29"), null);
  assert.equal(p("1900-02-29"), null);
  const v = versionUpsert([], "1991-01", {
    mode: "shift",
    anchor: "2019-12-31",
    on: 2,
    off: 2,
    phase: "work",
    hours: 12,
    week: 40,
    travelOut: 0,
    travelBack: 0,
  });
  let r = summarizeTimeline(p("2019-12-31"), p("2020-01-03"), v, "1991-01");
  assert.equal(r.min, 2);
  assert.equal(r.unavailable, 0);
  assert.equal(buildICSHistory(p("2019-12-31"), p("2020-01-03"), v, "1991-01").count, 2);
});
test("historical actual holidays and signed transfers not new holiday law", () => {
  for (const t of ["2020-12-01", "2020-12-17", "2021-12-01", "2021-12-17"])
    assert.equal(classify(p(t), "std").kind, "holiday");
  assert.equal(classify(p("2022-10-25"), "std").kind, "holiday");
  assert.equal(classify(p("2022-12-01"), "std").kind, "work");
  for (const t of [
    "2020-01-05",
    "2020-05-11",
    "2020-12-20",
    "2021-07-03",
    "2022-03-05",
    "2023-07-01",
  ])
    assert.equal(classify(p(t), "std").kind, "work");
  for (const t of [
    "2020-01-03",
    "2020-05-08",
    "2020-12-18",
    "2021-07-05",
    "2022-03-07",
    "2023-07-07",
  ])
    assert.equal(classify(p(t), "std").kind, "transfer");
});
test("unknown date manual premium needs opt-in and explicit hours; no auto retro holiday", () => {
  const t = p("2019-01-01"),
    c = {
      mode: "shift",
      anchor: "2019-01-01",
      on: 22,
      off: 22,
      phase: "work",
      hours: 12,
      week: 40,
      travelOut: 0,
      travelBack: 0,
    },
    base = {
      hoursMode: "schedule",
      holidayEnabled: true,
      restEnabled: false,
      weekendEnabled: false,
      multiplier: 1.5,
      compensation: "pay",
      worked: {},
      holidayManual: {},
    };
  let r = premiumCalc(t, t, "shift", c, base, 2000);
  assert.equal(r.extra, 0);
  assert.equal(r.unverified, 1);
  r = premiumCalc(t, t, "shift", c, { ...base, holidayManual: { "2019-01-01": true } }, 2000);
  assert.equal(r.extra, 0);
  r = premiumCalc(
    t,
    t,
    "shift",
    c,
    { ...base, worked: { "2019-01-01": 12 }, holidayManual: { "2019-01-01": true } },
    2000,
  );
  assert.equal(r.extra, 12000);
  assert.equal(r.manualHolidayHours, 12);
  assert.equal(
    premiumCalc(
      t,
      t,
      "shift",
      c,
      {
        ...base,
        holidayEnabled: false,
        worked: { "2019-01-01": 12 },
        holidayManual: { "2019-01-01": true },
      },
      2000,
    ).extra,
    0,
  );
});
const schedule = {
  mode: "shift",
  anchor: "1991-01-01",
  on: 22,
  off: 22,
  phase: "work",
  week: 40,
  hours: 12,
  travelOut: 0,
  travelBack: 0,
};
const pay = {
  kind: "hour",
  rate: 2000,
  hoursMode: "schedule",
  prorate: false,
  basis: "std40",
  annual: false,
  addons: [],
  holidayEnabled: false,
  restEnabled: false,
  weekendEnabled: false,
  multiplier: 1.5,
  compensation: "pay",
  salaryRateMode: "manual",
  premiumRate: null,
  deductions: [],
  indexEnabled: false,
  indexPercent: 0,
  indexBase: "1991-01",
};
const h = {
  schema: 1,
  start: "1991-01",
  schedules: [{ effective: "1991-01", value: schedule }],
  pays: [{ effective: "1991-01", value: pay }],
  worked: { "2000-02-29": 12 },
  travelManual: {},
  manualByMonth: { "1992-01": 100 },
  holidayManual: { "2000-02-29": true },
  showAd: false,
  theme: "dark",
  accent: "navy",
};
const envelope = (x) => JSON.stringify({ format: "calendar-kz-local-v1", history: x });
test("strict local backup round trip; legacy V5 holiday field optional; reject invalid records, duplicate version, oversized and wrong schema", () => {
  assert.deepEqual(validateBackup(envelope(h)), h);
  const legacy = { ...h };
  delete legacy.holidayManual;
  assert.deepEqual(validateBackup(envelope(legacy)).holidayManual, {});
  assert.throws(() => validateBackup('{"format":"wrong"}'));
  assert.throws(() =>
    validateBackup(envelope({ ...h, schedules: [h.schedules[0], h.schedules[0]] })),
  );
  assert.throws(() => validateBackup(envelope({ ...h, worked: { "2000-02-30": 12 } })));
  assert.throws(() => validateBackup(envelope({ ...h, worked: { "2000-02-29": 99 } })));
  assert.throws(() => validateBackup("x".repeat(1048577)));
});
