import test from "node:test";
import { strict as a } from "node:assert";
import {
  defaultsKZ,
  payroll,
  actualHours,
  monthBounds,
  officialNorm,
  iso,
  scheduledDailyHours,
  premiumCalc,
  indexedRate,
  payEstimate,
  taxOptions,
} from "../assets/calendar.mjs";
const calc = (g = 588000, v = {}, key = "2026-01", previous = null, rows = []) =>
  payroll(g, g, rows, { ...defaultsKZ, standard: true, relief: true, ...v }, key, previous);
test("2026 / 2027 and support", () => {
  const z = calc(588000, { children: "1" });
  a.deepEqual(
    z.details.map((x) => x.amount),
    [58800, 11760, 38769, 119667.75],
  );
  a.deepEqual([z.taxable, z.after, z.net], [387690, 478671, 359003.25]);
  const u = calc(588000, {}, "2027-01", 99999999);
  a.deepEqual([u.relief, u.taxable, u.details[2].amount, u.after], [140790, 376650, 37665, 479775]);
  a.equal(calc(588000, { children: "2" }).details.at(-1).amount, 159557);
  a.equal(calc(588000, { children: "3" }).net, 239335.5);
  a.equal(calc(588000, { children: "percent", custom: 25, confirmed: 100 }).net, 478646);
  a.equal(calc(588000, { children: "fixed", custom: 100 }).net, 478571);
});
test("YTD crossing, unknown prior, overrides, reset, caps", () => {
  for (const [year, mrp, m] of [
    [2026, 4325, 85000],
    [2027, 4693, 110000],
  ]) {
    const k = year + "-02",
      t = 8500 * mrp,
      v = { opv: false, medical: false, relief: false };
    a.equal(calc(200, v, k, t - 100).total, 25);
    a.equal(calc(100, v, k, t - 100).total, 10);
    a.equal(calc(100, v, k, t).total, 15);
    a.equal(calc(100, v, k).partial, true);
    a.equal(calc(100, { ...v, period: k, ytd: t }, k).total, 15);
    a.equal(calc(100, { ...v, period: k, ytd: t }, year + "-03").partial, true);
    a.deepEqual(
      calc(1e7, {}, k)
        .details.slice(0, 2)
        .map((x) => x.amount),
      [m * 5, m * 0.4],
    );
  }
});
test("zero, manual years, switches and order", () => {
  a.equal(calc(0).net, 0);
  a.equal(calc(2000).taxable, 0);
  for (const y of [1991, 2024, 2025, 2028]) a.equal(calc(588000, {}, y + "-03").total, 0);
  a.equal(calc(588000, { standard: false }).total, 0);
  a.equal(calc(588000, { opv: false, medical: false, ipn: false }).total, 0);
  a.equal(
    calc(588000, { children: "1" }, "2026-01", null, [
      { name: "X", value: 10, basis: "after", type: "percent", enabled: true },
    ]).net,
    311136.15,
  );
  a.throws(() => taxOptions({ ...defaultsKZ, children: "percent", custom: 103 }));
});
test("QA March 36h, all 17 overrides", () => {
  const [l, r] = monthBounds(2025, 2),
    c = { mode: "std", week: 36 },
    worked = {};
  for (let t = l; t <= r; t += 86400000)
    if (scheduledDailyHours(t, "std", c) > 0) worked[iso(t)] = 0;
  a.equal(Object.keys(worked).length, 17);
  const adj = premiumCalc(l, r, "std", c, { worked, multiplier: 1.5 }, 1500);
  const hours = actualHours(officialNorm(2, "std", 36, 2025).hours, adj.adjust);
  a.equal(hours, 0);
  a.equal(payEstimate({ kind: "hour", rate: 1500, hours }).total, 0);
});
test("QA indexing half up", () => {
  a.equal(indexedRate(100000.5, true, 13, "2025-02", 2026, 1).rate, 113000.57);
  a.equal(indexedRate(100000.5, true, 13, "2025-02", 2027, 1).rate, 127690.64);
});
test("Saturday holiday, no stacking, skipped shift, alternate rest", () => {
  const t = Date.UTC(2025, 2, 8),
    c = {
      mode: "shift",
      anchor: "2025-03-08",
      on: 2,
      off: 2,
      hours: 8,
      phase: "work",
      travelOut: 0,
      travelBack: 0,
      travelManual: {},
    };
  const extra = (h, compensation = "pay") =>
    premiumCalc(
      t,
      t,
      "shift",
      c,
      {
        worked: { "2025-03-08": h },
        holidayEnabled: true,
        restEnabled: true,
        weekendEnabled: true,
        multiplier: 1.5,
        compensation,
      },
      1500,
    ).extra;
  a.equal(extra(8), 6000);
  a.equal(extra(0), 0);
  a.equal(extra(8, "rest"), 0);
});
