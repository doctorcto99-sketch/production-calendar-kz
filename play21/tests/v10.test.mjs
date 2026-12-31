import test from "node:test";
import { strict as a } from "node:assert";
import {
  classify,
  parseISO,
  scheduledDailyHours,
  personalPlan,
  officialNorm,
  monthBounds,
  premiumCalc,
  actualHours,
} from "../assets/calendar.mjs";
import { buildICSHistory, nextWorkTimeline } from "../assets/extras.mjs";
const key = "2027-01-05",
  t = parseISO(key),
  bounds = monthBounds(2027, 0);
const schedule = (status, plan, mode = "std") => ({
  mode,
  week: 40,
  on: 28,
  off: 28,
  hours: 12,
  phase: "work",
  travelOut: 0,
  travelBack: 0,
  anchor: key,
  days: { [key]: { status, plan } },
});
test("Training 11h with fact 8h preserves the official norm and corrects only once", () => {
  for (const mode of ["std", "shift", "six"]) {
    const c = schedule("training", 11, mode),
      original = scheduledDailyHours(t, mode, { ...c, days: {} });
    a.equal(scheduledDailyHours(t, mode, c), 11);
    const base = mode === "shift" ? 324 : officialNorm(0, mode).hours;
    const plan = personalPlan(...bounds, c, base);
    a.equal(plan, base - original + 11);
    const adjustment = premiumCalc(
      t,
      t,
      mode,
      c,
      { multiplier: 1.5, worked: { [key]: 8 } },
      1500,
    );
    a.equal(adjustment.adjust, -3);
    a.equal(actualHours(plan, adjustment.adjust), base - original + 8);
    a.equal(officialNorm(0, "std").hours, 144);
  }
});
test("Absences and zero plan affect personal ICS only", () => {
  for (const s of ["sick", "vacation", "travel", "off", "auto"]) {
    const c = schedule(s, 0);
    a.equal(classify(t, "std", c).kind, "off");
    a.equal(scheduledDailyHours(t, "std", c), 0);
    const v = [{ effective: "2027-01", value: c }];
    a.equal(buildICSHistory(t, t, v, "2027-01").count, 0);
    a.equal(classify(t, "std", {}).kind, "work");
  }
});
test("Future cycle and overrides do not change previous dates", () => {
  const c = schedule("training", 11, "shift");
  const v = [{ effective: "2027-01", value: c }];
  a.equal(buildICSHistory(t, t, v, "2027-01").count, 1);
  a.equal(classify(t + 56 * 864e5 * 15, "shift", c).kind, "work");
  a.equal(classify(t + 56 * 864e5 * 15 + 28 * 864e5, "shift", c).kind, "off");
});
test("The weekly projection is opt-in and never supplies an official norm", () => {
  const t = parseISO("2028-01-03");
  a.equal(classify(t, "std", {}).kind, "unknown");
  a.equal(classify(t, "std", { forecast: true }).estimated, true);
  a.equal(classify(t, "std", { forecast: true }).kind, "transfer");
  a.equal(officialNorm(0, "std", 40, 2028), null);
});
