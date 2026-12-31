import test from "node:test";
import assert from "node:assert/strict";
import { kzDate, nextWork, buildICS } from "../assets/extras.mjs";
import { parseISO } from "../assets/calendar.mjs";
const d = parseISO,
  c = { anchor: "2027-01-01", on: 2, off: 2 },
  ts = new Date("2026-12-30T10:00:00Z");
test("Kazakhstan local date at UTC+5 boundary", () => {
  assert.equal(kzDate(new Date("2026-12-31T18:59:59Z")), "2026-12-31");
  assert.equal(kzDate(new Date("2026-12-31T19:00:00Z")), "2027-01-01");
});
test("next standard work in 2027, starts before data flagged", () => {
  assert.deepEqual(nextWork("2026-12-30", "std", c), {
    status: "ok",
    date: "2027-01-05",
    days: 6,
    startsBeforeData: true,
  });
  assert.equal(nextWork("2027-01-05", "std", c).days, 0);
  assert.equal(nextWork("2027-01-07", "std", c).date, "2027-01-08");
  assert.equal(nextWork("2028-01-01", "std", c).status, "no-data");
});
test("countdown over confirmed rest days", () => {
  assert.deepEqual(nextWork("2027-07-04", "std", c), {
    status: "ok",
    date: "2027-07-07",
    days: 3,
    startsBeforeData: false,
  });
  assert.equal(nextWork("2027-12-17", "std", c).date, "2027-12-20");
});
test("shift next day independent of holiday", () => {
  assert.equal(nextWork("2027-01-01", "shift", c).days, 0);
  assert.equal(nextWork("2027-01-03", "shift", c).date, "2027-01-05");
  assert.equal(nextWork("2027-01-04", "shift", c).days, 1);
  assert.equal(
    nextWork("2028-02-29", "shift", { anchor: "2028-02-29", on: 2, off: 2 }).date,
    "2028-02-29",
  );
});
test("ICS standard Jan1–8 dates exactly 5/6/8 all-day and exclusive end", () => {
  let r = buildICS(d("2027-01-01"), d("2027-01-08"), "std", c, ts);
  assert.equal(r.count, 3);
  assert.equal(r.unknown, 0);
  assert.deepEqual(
    [...r.text.matchAll(/DTSTART;VALUE=DATE:(\d+)/g)].map((x) => x[1]),
    ["20270105", "20270106", "20270108"],
  );
  assert.deepEqual(
    [...r.text.matchAll(/DTEND;VALUE=DATE:(\d+)/g)].map((x) => x[1]),
    ["20270106", "20270107", "20270109"],
  );
  assert.match(r.text, /DTSTAMP:20261230T100000Z/);
  assert.ok(!r.text.includes("VALARM"));
  for (let l of r.text.split("\r\n")) assert.ok(Buffer.byteLength(l) <= 75);
});
test("ICS skips transferred days off and preserves shift leap day", () => {
  let r = buildICS(d("2027-07-05"), d("2027-07-05"), "std", c, ts);
  assert.equal(r.count, 0);
  assert.equal(r.unknown, 0);
  r = buildICS(
    d("2028-02-29"),
    d("2028-02-29"),
    "shift",
    { anchor: "2028-02-29", on: 2, off: 2 },
    ts,
  );
  assert.match(r.text, /DTSTART;VALUE=DATE:20280229/);
  assert.match(r.text, /DTEND;VALUE=DATE:20280301/);
});
test("ICS invalid/out-of-scope/bounded export", () => {
  assert.throws(() => buildICS(d("2027-01-08"), d("2027-01-01"), "std", c));
  assert.throws(() => buildICS(d("2028-01-01"), d("2028-01-08"), "std", c));
  assert.throws(() => buildICS(d("2027-01-01"), d("2028-01-02"), "shift", c));
  assert.throws(() => buildICS(null, d("2027-01-08"), "std", c));
});

test("ICS includes Saturday only", () => {
  let r = buildICS(d("2027-07-03"), d("2027-07-05"), "std", c, ts);
  assert.equal(r.count, 1);
  assert.equal(r.unknown, 0);
});
