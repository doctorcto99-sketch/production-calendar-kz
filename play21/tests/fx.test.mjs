import { test } from "node:test";
import { strict as a } from "node:assert";
import { convert, validQuote, validateTable } from "../assets/fx.mjs";
const quotes = { USD: ["500", "1"], RUB: ["55", "10"], VND: ["20", "1000"] };
test("FX decimal nominal and cross conversions", () => {
  a.equal(convert(500, "KZT", "USD", quotes), "1.00");
  a.equal(convert(1, "USD", "RUB", quotes), "90.91");
  a.equal(convert(1000, "VND", "KZT", quotes), "20.00");
  a.equal(convert(11, "KZT", "VND", quotes), "550.00");
  a.equal(convert(100, "RUB", "USD", quotes), "1.10");
  a.equal(convert(0, "KZT", "USD", quotes), "0.00");
  a.equal(convert(-502.5, "KZT", "USD", quotes), "-1.01");
  a.throws(() => convert(1, "KZT", "EUR", quotes));
});
test("Reject invalid rates and dates, distinguish stale from unavailable", () => {
  for (const r of [
    ["0", "1"],
    ["-1", "1"],
    ["12", "0"],
    ["33", "3"],
    [".1", "1"],
    ["NaN", "1"],
    [1, 1000],
  ])
    a.ok(!validQuote(r));
  const today = "2026-12-31";
  for (const date of ["2027-01-01", "2026-02-29", "2026-02-30", "bad"])
    a.ok(!validateTable({ date, quotes }, today));
  a.ok(validateTable({ date: "2026-12-30", quotes }, today));
  a.ok(!validateTable({ date: "2026-12-30", quotes }, today, today));
});

test("Fractional hours and monthly net round only after division", () => {
  a.equal(convert(100000, "KZT", "USD", quotes, 144), "1.39");
  a.equal(convert(100000, "KZT", "USD", quotes, 7.2), "27.78");
  a.throws(() => convert(100000, "KZT", "USD", quotes, 0));
});
test("Nominal 100 KRW, USD and immutable KZT base",()=>{
 const q={USD:["500","1"],KRW:["35","100"]};
 const base=7000;
 a.equal(convert(base,"KZT","USD",q),"14.00");
 a.equal(convert(base,"KZT","KRW",q),"20000.00");
 a.equal(convert(14,"USD","KRW",q),"20000.00");
 a.equal(convert(20000,"KRW","KZT",q),"7000.00");
 a.equal(convert(base,"KZT","KZT",q),"7000.00");
});
