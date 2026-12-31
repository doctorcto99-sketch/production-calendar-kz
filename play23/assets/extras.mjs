import {
  parseISO,
  iso,
  addDays,
  classify,
  summarize,
  shiftValid,
  standardMode,
  SUPPORTED_YEARS,
  asOf,
  monthOf,
} from "./calendar.mjs";
const TIMEZONE = "Asia/Almaty";
const dayFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIMEZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export function kzDate(now = new Date()) {
  const p = Object.fromEntries(
    dayFormatter.formatToParts(now).map((x) => [x.type, x.value]),
  );
  return p.year + "-" + p.month + "-" + p.day;
}
export function nextWork(from, mode, c) {
  const t = parseISO(from);
  if (t === null) return { status: "invalid" };
  let start = t,
    limit;
  if (standardMode(mode)) {
    const first = parseISO("2027-01-01"),
      last = parseISO("2027-12-31");
    if (t > last) return { status: "no-data" };
    start = Math.max(t, first);
    limit = last;
  } else {
    if (!shiftValid(c)) return { status: "invalid" };
    limit = addDays(t, c.on + c.off);
  }
  for (let v = start; v <= limit; v = addDays(v, 1)) {
    const info = classify(v, mode, c);
    if (info.kind === "unknown")
      return { status: "uncertain", date: iso(v), days: (v - t) / 86400000 };
    if (info.kind === "work")
      return {
        status: "ok",
        date: iso(v),
        days: (v - t) / 86400000,
        startsBeforeData: t < start,
      };
  }
  return { status: "no-data" };
}
function escapeText(s) {
  return String(s)
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}
function fold(s) {
  const enc = new TextEncoder();
  let parts = [],
    line = "",
    n = 0;
  for (const c of s) {
    let z = enc.encode(c).length;
    if (n + z > 75) {
      parts.push(line);
      line = " ";
      n = 1;
    }
    line += c;
    n += z;
  }
  parts.push(line);
  return parts.join("\r\n");
}
export function buildICS(a, b, mode, c, now = new Date()) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a)
    throw Error("Укажи правильные даты.");
  if ((b - a) / 86400000 >= 366)
    throw Error("Экспортируй не более 366 дней за один раз.");
  if (
    standardMode(mode) &&
    (iso(a).slice(0, 4) !== "2027" || iso(b).slice(0, 4) !== "2027")
  )
    throw Error("Официальные данные только на 2027 год.");
  const stamp = now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const items = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Timon Tools//KZ Work Calendar//RU",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  let count = 0,
    unknown = 0;
  for (let t = a; t <= b; t = addDays(t, 1)) {
    const info = classify(t, mode, c);
    if (info.kind === "unknown") {
      unknown++;
      continue;
    }
    if (info.kind !== "work") continue;
    const day = iso(t).replace(/-/g, ""),
      end = iso(addDays(t, 1)).replace(/-/g, ""),
      label = standardMode(mode) ? "Рабочий день KZ" : "Запланированная смена";
    items.push(
      "BEGIN:VEVENT",
      "UID:kz-calendar-" + mode + "-" + day + "@local.calendar",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + day,
      "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" + escapeText(label),
      "DESCRIPTION:" +
        escapeText(
          "Расчёт календарного дня. Не уведомление и не расчёт оплаты.",
        ),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
    count++;
  }
  items.push("END:VCALENDAR");
  return { text: items.map(fold).join("\r\n") + "\r\n", count, unknown };
}
export const KZ_TZ = TIMEZONE;

export function nextWorkTimeline(from, versions, start) {
  const t = parseISO(from);
  if (t === null) return { status: "invalid" };
  for (let v = t; v <= addDays(t, 366); v = addDays(v, 1)) {
    const m = monthOf(v);
    if (m < start) continue;
    const f = asOf(versions, m, true);
    if (!f) return { status: "no-data" };
    const info = classify(v, f.value.mode, f.value);
    if (info.kind === "unknown")
      return { status: "uncertain", date: iso(v), days: (v - t) / 86400000 };
    if (info.kind === "work")
      return {
        status: "ok",
        date: iso(v),
        days: (v - t) / 86400000,
        startsBeforeData: monthOf(t) < start,
      };
  }
  return { status: "no-data" };
}
export function buildICSHistory(a, b, versions, start, now = new Date()) {
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    b < a ||
    (b - a) / 86400000 >= 366
  )
    throw Error("Экспорт не более 366 дней.");
  const stamp = now.toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z",
    items = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Timon Tools//KZ Work Calendar//RU",
      "CALSCALE:GREGORIAN",
      "METHOD:PUBLISH",
    ];
  let count = 0,
    unknown = 0;
  for (let t = a; t <= b; t = addDays(t, 1)) {
    const m = monthOf(t),
      v = m >= start ? asOf(versions, m, true) : null;
    if (!v) {
      unknown++;
      continue;
    }
    const mode = v.value.mode,
      info = classify(t, mode, v.value);
    if (info.kind === "unknown") {
      unknown++;
      continue;
    }
    if (info.kind !== "work") continue;
    const day = iso(t).replace(/-/g, ""),
      end = iso(addDays(t, 1)).replace(/-/g, "");
    items.push(
      "BEGIN:VEVENT",
      "UID:kz-calendar-history-" + day + "@local.calendar",
      "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + day,
      "DTEND;VALUE=DATE:" + end,
      "SUMMARY:" +
        escapeText(
          standardMode(mode) ? "Рабочий день KZ" : "Запланированная смена",
        ),
      "TRANSP:TRANSPARENT",
      "END:VEVENT",
    );
    count++;
  }
  items.push("END:VCALENDAR");
  return { text: items.map(fold).join("\r\n") + "\r\n", count, unknown };
}
