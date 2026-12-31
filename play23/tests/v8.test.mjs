import test from "node:test";
import { strict as a } from "node:assert";
import { readFileSync } from "node:fs";
import {
  classify,
  parseISO as date,
  iso,
  officialNorm,
  scheduledDailyHours,
  premiumCalc,
  actualHours,
  payEstimate,
  defaultsKZ,
  payroll,
  isHoliday,
} from "../assets/calendar.mjs";
import { buildICS, buildICSHistory, nextWorkTimeline } from "../assets/extras.mjs";
const data = JSON.parse(readFileSync(new URL("./official-balance-extract.json", import.meta.url)));
const start = date("2027-01-01"),
  end = date("2027-12-31");
const holidays =
  "01-01 01-02 01-07 03-08 03-15 03-21 03-22 03-23 05-01 05-07 05-09 05-16 07-06 10-25 12-16".split(
    " ",
  );
const transfers = {
  std: "01-04 03-24 05-03 05-10 07-05 12-17".split(" "),
  six: ["03-24", "05-10"],
};
function expected(t, mode) {
  const d = iso(t).slice(5),
    w = new Date(t).getUTCDay();
  if (holidays.includes(d)) return "holiday";
  if (transfers[mode].includes(d)) return "transfer";
  if (mode === "std" && ["07-03", "12-11"].includes(d)) return "work";
  return w === 0 || (mode === "std" && w === 6) ? "off" : "work";
}
test("2027 published source and XLS digest reference", () => {
  a.equal(data.sha256, "edcde164410965dd4a2bcfb8effb51e876abce2054175c23a3502ccc7f54d60d");
  a.equal(data.date, "25.12.2026");
  a.match(data.status, /отдельный подписанный акт переноса независимо не установлен/);
});
for (const mode of ["std", "six"]) {
  const versions = [{ effective: "2027-01", value: { mode, week: 40 } }];
  test(mode + " 365 dates including all holidays, work swaps, transfers and regular days", () => {
    for (let t = start; t <= end; t += 86400000) {
      a.equal(classify(t, mode, {}).kind, expected(t, mode), iso(t));
      a.equal(isHoliday(iso(t)), expected(t, mode) === "holiday", iso(t));
    }
  });
  for (const week of [36, 40])
    test(mode + " " + week + "h 12 monthly balances", () => {
      const column = (mode === "std" ? 2 : 4) + (week === 36 ? 4 : 0);
      for (let m = 0; m < 12; m++) {
        let h = 0,
          n = 0;
        for (let t = Date.UTC(2027, m, 1); t < Date.UTC(2027, m + 1, 1); t += 86400000) {
          const hours = scheduledDailyHours(t, mode, { week });
          h += hours;
          if (hours) n++;
        }
        const ref = data.months[m].slice(column, column + 2),
          r = officialNorm(m, mode, week, 2027);
        a.deepEqual([n, +h.toFixed(2)], ref);
        a.deepEqual([r.days, r.hours], ref);
      }
    });
  test(mode + " ICS and historical ICS match full calendar", () => {
    const dates = [];
    for (let t = start; t <= end; t += 86400000)
      if (expected(t, mode) === "work") dates.push(iso(t).replaceAll("-", ""));
    for (const r of [
      buildICS(start, end, mode, {}),
      buildICSHistory(start, end, versions, "2027-01"),
    ]) {
      a.equal(r.unknown, 0);
      a.equal(r.count, mode === "std" ? 247 : 299);
      a.deepEqual(
        [...r.text.matchAll(/DTSTART;VALUE=DATE:(\d{8})/g)].map((m) => m[1]),
        dates,
      );
    }
    a.equal(
      nextWorkTimeline("2027-07-04", versions, "2027-01").date,
      mode === "std" ? "2027-07-07" : "2027-07-05",
    );
  });
}
for (const key of ["2027-07-03", "2027-07-05", "2027-12-11", "2027-12-17"])
  test(key + " personal plan, rest, zero, Saturday contract and ICS", () => {
    const t = date(key),
      sat = new Date(t).getUTCDay() === 6;
    const c = {
      mode: "shift",
      week: 40,
      anchor: key,
      phase: "work",
      on: 2,
      off: 2,
      hours: 12,
      travelOut: 0,
      travelBack: 0,
      travelManual: {},
    };
    const calc = (phase, h, weekendEnabled, restEnabled) =>
      premiumCalc(
        t,
        t,
        "shift",
        { ...c, phase },
        {
          worked: { [key]: h },
          holidayEnabled: true,
          restEnabled,
          weekendEnabled,
          multiplier: 1.5,
        },
        1500,
      );
    const r = calc("work", 8, false, true);
    a.deepEqual([r.blocked, r.adjust, r.extra, r.overrides], [0, -4, 0, 1]);
    a.equal(
      payEstimate({ kind: "hour", hours: actualHours(12, r.adjust), rate: 1500 }).total - 18000,
      -6000,
    );
    const q = calc("work", 8, true, true);
    a.deepEqual([q.blocked, q.rest, q.contract, q.extra], [0, 0, sat ? 8 : 0, sat ? 6000 : 0]);
    const off = calc("off", 8, true, true);
    a.deepEqual([off.blocked, off.rest, off.adjust, off.extra, off.contract], [0, 8, 8, 6000, 0]);
    const zero = calc("work", 0, true, true);
    a.deepEqual([zero.adjust, zero.extra], [-12, 0]);
    for (const phase of ["off", "work"])
      a.equal(
        buildICSHistory(t, t, [{ effective: "2027-01", value: { ...c, phase } }], "2027-01").count,
        phase === "work" ? 1 : 0,
      );
  });
test("2026 and 2027 do not carry unused relief into February", () => {
  for (const year of [2026, 2027]) {
    const v = { ...defaultsKZ, standard: true, relief: true };
    const jan = payroll(100, 100, [], v, year + "-01");
    const feb = payroll(588000, 588000, [], v, year + "-02", jan.cumulative);
    a.equal(jan.taxable, 0);
    a.equal(feb.relief, year === 2026 ? 129750 : 140790);
  }
});
