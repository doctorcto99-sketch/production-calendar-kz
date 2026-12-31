import {state as edition, warning as provisional, usingEdition, normFor} from "./forecast.mjs";
function balance(m,mode,week,y){
  return y>=2028 ? normFor(y,m,mode,week) : officialNorm(m,mode,week,y);
}
import { attendance, paidPlan, payWindow, monthOvertime, checkAccounts, ACCOUNT_FROM } from "./calendar.mjs";
import { paletteValid, saveIfChanged, officialTile, mark, legend, setupPalette, openPalette, restoreAccent, saveAccent } from "./palette.mjs";
import { initFx } from "./fx.mjs";
import {
  decode,
  categories,
  personalPlan,
  scheduledDailyHours,
} from "./calendar.mjs";
import { payroll, taxOptions, actualHours } from "./calendar.mjs";
import {
  parseISO,
  iso,
  monthBounds,
  monthGrid,
  classify,
  summarize,
  shiftValid,
  shiftStatus,
  OFFICIAL_MONTHS,
  SIX_MONTHS,
  SIX_HOURS,
  standardMode,
  officialNorm,
  shiftHoursValid,
  travelValid,
  travelStatus,
  travelCounts,
  holidayCount,
  payEstimate,
  premiumCalc,
  workedHourValid,
  indexedRate,
  deductionEstimate,
  moneyValid,
  asOf,
  versionUpsert,
  validMonth,
  SUPPORTED_YEARS,
  YEAR_BALANCES,
  summarizeTimeline,
  validateBackup,
} from "./calendar.mjs";
import { kzDate, nextWorkTimeline, buildICSHistory } from "./extras.mjs";
const $ = (id) => document.getElementById(id),
  fmt = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    day: "numeric",
    month: "long",
    year: "numeric",
  }),
  monthFmt = new Intl.DateTimeFormat("ru-RU", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  });
const defaultPrefs = {
  mode: "std",
  anchor: "2027-01-01",
  on: 2,
  off: 2,
  phase: "work",
  week: 40,
  hours: 12,
  travelOut: 0,
  travelBack: 0,
  travelManual: {},
  showAd: false,
};
let saved = {};
try {
  saved = JSON.parse(localStorage.getItem("calendar-kz-2027-v1") || "{}") || {};
} catch {}
let prefs = { ...defaultPrefs, ...saved };
if (!shiftValid(prefs))
  prefs = { ...defaultPrefs, showAd: prefs.showAd !== false };
if (prefs.mode !== "shift" && !standardMode(prefs.mode)) prefs.mode = "std";
prefs.phase = prefs.phase === "off" ? "off" : "work";
prefs.week = prefs.week === 36 ? 36 : 40;
prefs.hours = shiftHoursValid(prefs.hours) ? prefs.hours : 12;
if (!travelValid(prefs)) {
  prefs.travelOut = 0;
  prefs.travelBack = 0;
}
if (
  !prefs.travelManual ||
  typeof prefs.travelManual !== "object" ||
  Array.isArray(prefs.travelManual)
)
  prefs.travelManual = {};
prefs.showAd = prefs.showAd !== false;
let year = 2027,
  month = 0,
  selected = null,
  history = null,
  drafting = false,
  undoState = null;
function save() {
  if (drafting) return;
  if (history) {
    history.travelManual = clone(prefs.travelManual);
    history.showAd = prefs.showAd;
    persistHistory();
  }
}
const fmtNum = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }),
  money = (n) => fmtNum.format(n) + " ₸";
const num = (a, b) => (a === b ? String(a) : a + "–" + b);
function stat(label, n) {
  const a = document.createElement("div");
  a.className = "stat";
  const l = document.createElement("p");
  l.textContent = label;
  const v = document.createElement("strong");
  v.textContent = n;
  a.append(l, v);
  return a;
}
function dateDetail(t) {
  const info = hasSchedule() ? classify(t, prefs.mode, prefs) : dayInfo(t).info;
  selected = t;
  const a = document.createElement("strong");
  a.textContent = fmt.format(new Date(t)) + " · " + info.label;
  const b = document.createElement("span");
  b.textContent =
    info.event ||
    (prefs.mode === "shift"
      ? "Повторяющийся цикл " + prefs.on + "/" + prefs.off
      : "");
  $("travelOptions").replaceChildren();
  $("detail").replaceChildren(a, b);
  const entry = history.days[iso(t)],
    fact = history.worked[iso(t)];
  if (entry || fact != null) {
    const summary = document.createElement("small");
    summary.textContent = [
      entry?.plan != null ? "Присутствие " + entry.plan + " ч" : "",
      fact != null ? "Факт " + fact + " ч" : "",
      entry?.note || "",
      entry?.reminder?.when?.replace("T", " ") || "",
    ]
      .filter(Boolean)
      .join(" · ");
    $("detail").append(summary);
  }
  if (
    hasSchedule() &&
    prefs.mode === "shift" &&
    info.kind === "off" &&
    !history.days[iso(t)]?.status?.match(/^(?!auto)/)
  ) {
    const d = document.createElement("div");
    d.className = "manualTravel";
    const current = travelStatus(t, prefs);
    const text = document.createElement("span");
    text.textContent =
      current === "out"
        ? "Дорога на вахту"
        : current === "back"
          ? "Дорога с вахты"
          : "Межвахта";
    $("travelOptions").append(text);
    for (const [key, label] of [
      ["out", "На вахту"],
      ["back", "С вахты"],
      ["none", "Без дороги"],
      ["auto", "Авто"],
    ]) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = label;
      btn.addEventListener("click", () => {
        if (key === "auto") delete prefs.travelManual[iso(t)];
        else prefs.travelManual[iso(t)] = key;
        save();
        render();
      });
      d.append(btn);
    }
    $("travelOptions").append(d);
  }

  editor(t);
  for (const btn of $("grid").querySelectorAll("button")) {
    const sel = Number(btn.dataset.t) === t;
    btn.classList.toggle("selected", sel);
    btn.setAttribute("aria-pressed", String(sel));
  }
}
function render() {
  const st = standardMode(prefs.mode);
  $("stdBtn").setAttribute("aria-pressed", String(prefs.mode === "std"));
  $("sixBtn").setAttribute("aria-pressed", String(prefs.mode === "six"));
  $("shiftBtn").setAttribute("aria-pressed", String(!st));
  $("shiftSetup").hidden = st;
  $("normSetup").hidden = !st;
  $("week40").setAttribute("aria-pressed", String(prefs.week === 40));
  $("week36").setAttribute("aria-pressed", String(prefs.week === 36));
  $("activeSchedule").textContent = st
    ? (prefs.mode === "six" ? "6/1" : "5/2") + " · " + prefs.week + " ч/нед."
    : prefs.on +
      "/" +
      prefs.off +
      " · " +
      fmtNum.format(prefs.hours) +
      " ч/смена";
  $("calcMode").textContent = st
    ? prefs.mode === "six"
      ? "6/1"
      : "5/2"
    : prefs.on + "/" + prefs.off;
  for (const id of ["start", "end"]) {
    $(id).min = "1991-01-01";
    $(id).max = "2100-12-31";
  }
  $("monthLabel").textContent = monthFmt
    .format(new Date(Date.UTC(year, month, 1)))
    .replace(/^./, (x) => x.toUpperCase());
  $("monthJump").value = String(month);
  if (![...$("yearSelect").options].some((x) => x.value === String(year))) {
    const opt = document.createElement("option");
    opt.value = String(year);
    opt.textContent = String(year);
    $("yearSelect").append(opt);
  }
  $("yearSelect").value = String(year);
  $("prev").disabled = year === 1991 && month === 0;
  $("next").disabled = year === 2100 && month === 11;
  const [a, b] = monthBounds(year, month),
    r = summarize(a, b, prefs.mode, prefs);
  const datesKnown = year>=2028||SUPPORTED_YEARS.includes(year),
    official = st ? balance(month, prefs.mode, prefs.week, year) : null,
    tc = st ? { out: 0, back: 0, total: 0 } : travelCounts(a, b, prefs);
  $("estimate").textContent = year>2027 ? provisional(year) : "";
  if(edition.error)$("estimate").textContent+=" Не удалось обновить календарь. Используется доступная редакция.";
  $("stats").replaceChildren(
    stat(
      st ? "Рабочие" : "Смены",
      st
        ? official
          ? datesKnown
            ? num(r.min, r.max)
            : official.days
          : "—"
        : num(r.min, r.max),
    ),
    stat(
      st ? "Выходные / переносы" : "Межвахта без дороги",
      st
        ? official && datesKnown
          ? num(r.minOff - r.holiday, r.maxOff - r.holiday)
          : "—"
        : r.minOff - tc.total,
    ),
    stat(
      st ? "Праздн. / особые" : "Праздники (справка)",
      st
        ? official && datesKnown
          ? r.holiday
          : "—"
        : datesKnown
          ? holidayCount(a, b)
          : "—",
    ),
    stat(st ? "Дней" : "Дорога на / с", st ? r.days : tc.out + " / " + tc.back),
  );
  const hh = document.createElement("strong"),
    hp = document.createElement("p");
  const h = scheduled(month);
  hh.textContent = Number.isFinite(h)
    ? fmtNum.format(st ? official.hours : h) + " ч"
    : "Нет данных";
  hp.textContent = st
    ? official
      ? "Норма " +
        prefs.week +
        " ч/нед. · " +
        (year>2027?"предварительный расчёт":YEAR_BALANCES[year].method === "rules"
          ? "расчёт по официальным правилам; год сверён"
          : YEAR_BALANCES[year].method === "official_example"
            ? "пример баланса 2015, без дат"
            : "XLS Минтруда от " + YEAR_BALANCES[year].date)
      : "Официальные нормы не подтверждены"
    : "По графику · " +
      fmtNum.format(prefs.hours) +
      " ч/смена" + (prefs.pause?" · перерыв "+prefs.pause+" мин":"") + " · не табель явки";
  $("monthHours").replaceChildren(hh, hp);
  $("planTitle").textContent =
    (st ? "Рабочих дней · " : "Смен · ") +
    (st && !datesKnown && !(year > 2027 && hasSchedule())
      ? (official?.days ?? "—")
      : r.work) +
    "  ·  Подробнее" +
    (r.unknown ? " · есть спорные даты" : "");
  if (st) {
    $("monthNote").textContent = official
      ? year>2027 ? provisional(year) : !datesKnown
        ? "Норма из официальной таблицы; отдельные даты не подтверждены."
        : r.unknown
          ? "XLS: " + official.days + " рабочих. Нет данных для отдельных дат."
          : (YEAR_BALANCES[year].method === "rules"
              ? "Расчёт по правилам, год сверён: "
              : "XLS Минтруда: ") +
            official.days +
            " рабочих · не личный табель."
      : "Официальные даты и нормы этого года не подтверждены. Личная вахта/личный 5/2/6/1 доступны в настройках.";
    $("monthNote").classList.toggle("warning", !official || r.unknown > 0);
  } else {
    $("monthNote").textContent =
      "Цикл " +
      prefs.on +
      "/" +
      prefs.off +
      " · " +
      (prefs.phase === "off" ? "начало отдыха " : "начало работы ") +
      fmt.format(new Date(parseISO(prefs.anchor))) +
      (SUPPORTED_YEARS.includes(year) ? "" : " · праздники не подтверждены");
    $("monthNote").classList.remove("warning");
  }
  let items = monthGrid(year, month, prefs.mode, prefs);
  $("grid").replaceChildren(
    ...items.map((i) => {
      if (!i) {
        const blank = document.createElement("div");
        blank.className = "empty";
        blank.setAttribute("aria-hidden", "true");
        return blank;
      }
      const btn = document.createElement("button");
      btn.type = "button";
      const mh =
        !SUPPORTED_YEARS.includes(year) &&
        pay.holidayManual?.[iso(i.t)] === true;
      btn.className =
        "day " +
        i.kind +
        (mh ? " manual-holiday" : "") +
        (i.travel === "out"
          ? " travel-out"
          : i.travel === "back"
            ? " travel-back"
            : "") +
        (i.holiday ? " shift-holiday" : "");
      btn.dataset.t = i.t;
      btn.textContent = i.day;

      btn.setAttribute(
        "aria-label",
        fmt.format(new Date(i.t)) +
          ", " +
          i.label +
          (mh ? ", ручная отметка праздника" : "") +
          (i.travel === "out"
            ? ", дорога на вахту"
            : i.travel === "back"
              ? ", дорога с вахты"
              : "") +
          (i.event ? ", " + i.event : ""),
      );
      btn.setAttribute("aria-pressed", String(selected === i.t));
      btn.classList.toggle("selected", selected === i.t);
      if (
        Object.prototype.hasOwnProperty.call(pay.worked, iso(i.t)) &&
        hasSchedule()
      ) {
        btn.classList.add("marked");
        btn.setAttribute(
          "aria-label",
          btn.getAttribute("aria-label") +
            ", факт " +
            pay.worked[iso(i.t)] +
            " ч",
        );
      }
      if (iso(i.t) === kzDate()) btn.setAttribute("aria-current", "date");
      mark(btn, i, prefs.mode, iso(i.t), history);
      btn.addEventListener("click", () => {
        openDay(i.t);
      });
      return btn;
    }),
  );
  renderAnnual();
  syncManualHours();
  renderPay();

  let displayPlan = h;
  if (year > 2027 && st && hasSchedule()) {
    displayPlan = weekdayPlan(a,b,prefs);
  }
  showHours(a, b, hasSchedule() || drafting ? displayPlan : null);
  if (selected !== null && selected >= a && selected <= b) dateDetail(selected);
  else {
    $("detail").textContent = "Нажмите на дату, чтобы указать часы.";
    selected = null;
  }
  calc(false);
  renderNext();
  overview();
  legend($(history.view > 1 ? "overview" : "grid"));
}
function calc(explicit) {
  if (explicit)
    $("icsNote").textContent =
      "Файл .ics содержит только подтверждённые рабочие дни или ваш цикл. Спорные даты пропускаются; до 366 дней.";
  const a = parseISO($("start").value),
    b = parseISO($("end").value);
  $("rangeError").textContent = "";
  if (a === null || b === null || a > b) {
    $("rangeResult").replaceChildren();
    $("rangeError").textContent = "Укажи корректные даты. Проверь даты.";
    return;
  }
  try {
    let r = summarizeTimeline(a, b, personalVersions().map(v=>({...v,value:{...v.value,forecast:true}})), history.start),
      h = document.createElement("strong"),
      p = document.createElement("p");
    h.textContent = r.unavailable
      ? "Неполная история"
      : num(r.min, r.max) + " раб. дн. / смен" + (iso(b)>="2028"?" · прогноз":"");
    p.textContent =
      "Всего " +
      r.days +
      " дн. · отдых " +
      num(r.minOff, r.maxOff) +
      (r.unknown ? " · неопределённых дат " + r.unknown : "") +
      (r.unavailable ? " · без истории/норм " + r.unavailable : "");
    $("rangeResult").replaceChildren(h, p);
  } catch (e) {
    $("rangeResult").replaceChildren();
    $("rangeError").textContent = e.message;
  }
}
function mode(m) {
  prefs.mode = m;
  if (drafting) $("saveScheduleVersion").checked = true;
  render();
}
$("stdBtn").addEventListener("click", () => mode("std"));
$("sixBtn").addEventListener("click", () => mode("six"));
$("shiftBtn").addEventListener("click", () => mode("shift"));
$("anchor").value = prefs.anchor;
$("on").value = prefs.on;
$("off").value = prefs.off;
$("phase").value = prefs.phase;
$("shiftHours").value = prefs.hours;
$("travelOut").value = prefs.travelOut;
$("travelBack").value = prefs.travelBack;
$("applyShift").addEventListener("click", () => {
  let c = {
    anchor: $("anchor").value,
    on: Number($("on").value),
    off: Number($("off").value),
    phase: $("phase").value,
    hours: Number($("shiftHours").value),
    pause: $("shiftPause").valueAsNumber,
    travelOut: Number($("travelOut").value),
    travelBack: Number($("travelBack").value),
  };
  if (!shiftValid(c) || !shiftHoursValid(c.hours) || !travelValid(c)) {
    $("shiftError").textContent =
      "Проверь дату, дни 1–180, часы с шагом 0,25 и суммарную дорогу не дольше межвахты.";
    return;
  }
  try { paidPlan(c.hours,c.pause); }
  catch(e){ $("shiftError").textContent=e.message; return; }
  $("shiftError").textContent = "";
  Object.assign(prefs, c);
  shiftPreview();
  if (drafting) $("saveScheduleVersion").checked = true;
  save();
  render();
});
function clearCyclePreview() {
  $("cyclePreview").replaceChildren();
  $("phasePreview").textContent = "";
  $("shiftError").textContent = "";
}
function syncPreset() {
  clearCyclePreview();
  const on = $("on").valueAsNumber, off = $("off").valueAsNumber;
  let selected = false;
  for (const b of document.querySelectorAll("#cycleOptions [data-rest]")) {
    const match = on === Number(b.dataset.cycle ?? b.dataset.personal) &&
      off === Number(b.dataset.rest);
    b.setAttribute("aria-pressed", String(match));
    selected ||= match;
  }
  $("customCycle").setAttribute("aria-pressed", String(!selected));
  const valid = $("on").validity.valid && $("off").validity.valid;
  $("cycleInfo").textContent = valid
    ? (selected ? "Цикл" : "Свой график") + " · " + on + "/" + off + " · " + (on + off) + " дн."
    : "Введите целые числа от 1 до 180.";
  $("swapCycle").disabled = !valid;
}
for (const b of document.querySelectorAll("#cycleOptions [data-rest]"))
  b.addEventListener("click", () => {
    $("on").value = b.dataset.cycle ?? b.dataset.personal;
    $("off").value = b.dataset.rest;
    syncPreset();
    if (drafting) $("saveScheduleVersion").checked = true;
  });
$("swapCycle").onclick = () => {
  const work = $("on").value;
  $("on").value = $("off").value;
  $("off").value = work;
  syncPreset();
  if (drafting) $("saveScheduleVersion").checked = true;
};
$("customCycle").onclick = () => {
  $("on").focus();
  $("on").select();
};
for (const id of ["on", "off"]) $(id).addEventListener("input", syncPreset);
for (const id of ["phase", "anchor", "travelOut", "travelBack", "effectiveMonth", "shiftHours", "shiftPause"])
  $(id).addEventListener("input", clearCyclePreview);
syncPreset();

function step(n) {
  const scale = history.view;
  if (scale < 0) return moveFocus(focusDay() + 86400000 * n * -scale);
  const dt = new Date(Date.UTC(year, month + n * scale, 1));
  jump(dt.getUTCFullYear(), dt.getUTCMonth());
}
$("prev").onclick = () => step(-1);
$("next").onclick = () => step(1);
$("monthJump").onchange = () => jump(year, +$("monthJump").value);
$("yearSelect").onchange = () => jump(+$("yearSelect").value, month);
$("dayJump").onchange = () =>
  moveFocus(Date.UTC(year, month, +$("dayJump").value));
$("resetMonth").onclick = () => moveFocus(parseISO(kzDate()));
$("start").value = "2027-01-01";
$("end").value = "2027-01-08";
$("week40").addEventListener("click", () => {
  prefs.week = 40;
  if (drafting) $("saveScheduleVersion").checked = true;
  render();
});
$("week36").addEventListener("click", () => {
  prefs.week = 36;
  if (drafting) $("saveScheduleVersion").checked = true;
  render();
});
for (const b of document.querySelectorAll("[data-hours]"))
  b.addEventListener("click", () => {
    clearCyclePreview();
    $("shiftHours").value = b.dataset.hours;
    syncHours();
  });
$("shiftPause").oninput=syncHours;
function syncHours() {
  try{
    const paid=paidPlan($("shiftHours").valueAsNumber,$("shiftPause").valueAsNumber);
    $("paidPreview").textContent="К оплате за смену · "+fmtNum.format(paid)+" ч";
  }catch(e){$("paidPreview").textContent=e.message}
  for (const b of document.querySelectorAll("[data-hours]"))
    b.setAttribute(
      "aria-pressed",
      String($("shiftHours").value === b.dataset.hours),
    );
}
$("shiftHours").addEventListener("input", syncHours);
syncHours();
$("openSettings").addEventListener("click", openEditor);
for (const id of ["closeSettings", "cancelSettings"])
  $(id).addEventListener("click", cancelEditor);
$("doneSettings").addEventListener("click", commitEditor);
$("settingsDialog").addEventListener("cancel", (e) => {
  e.preventDefault();
  cancelEditor();
});
$("settingsDialog").addEventListener("close", () => {
  if (drafting) {
    drafting = false;
    loadMonth();
    applyTheme(history.theme, history.accent);
    render();
  }
  $("openSettings").focus();
});
$("undoHistory").addEventListener("click", undoHistoryChange);
for (const id of [
  "anchor",
  "phase",
  "on",
  "off",
  "shiftHours",
  "shiftPause",
  "travelOut",
  "travelBack",
])
  $(id).addEventListener("input", () => {
    if (drafting) $("saveScheduleVersion").checked = true;
  });
for (const b of document.querySelectorAll("[data-hours]"))
  b.addEventListener("click", () => {
    if (drafting) $("saveScheduleVersion").checked = true;
  });
$("rangeForm").addEventListener("submit", (e) => {
  e.preventDefault();
  calc(true);
});
const payDefault = {
  kind: "hour",
  rate: null,
  hoursMode: "schedule",
  manualByMonth: {},
  holidayManual: {},
  prorate: false,
  basis: "std40",
  annual: false,
  addons: [],
  worked: {},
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
  indexBase: "2027-01",
};
let pay = { ...payDefault };
try {
  const z = JSON.parse(localStorage.getItem("calendar-kz-pay-v1") || "{}");
  pay = { ...payDefault, ...z };
  if (!Array.isArray(pay.addons) || pay.addons.length > 30) pay.addons = [];
  if (!pay.manualByMonth || typeof pay.manualByMonth !== "object")
    pay.manualByMonth = {};
  if (
    !pay.worked ||
    typeof pay.worked !== "object" ||
    Array.isArray(pay.worked)
  )
    pay.worked = {};
  if (!Array.isArray(pay.deductions) || pay.deductions.length > 30)
    pay.deductions = [];
} catch {}
const clone = (v) => JSON.parse(JSON.stringify(v));
function scheduleSnapshot(v) {
  const { forecast, days, travelManual, showAd, ...rest } = v;
  return clone(rest);
}
function paySnapshot(v) {
  const { worked, manualByMonth, holidayManual, ...rest } = v;
  return clone(rest);
}
function makeInitial() {
  return {
    schema: 1,
    start: "2027-01",
    schedules: [{ effective: "2027-01", value: scheduleSnapshot(prefs) }],
    pays: [{ effective: "2027-01", value: paySnapshot(pay) }],
    travelManual: clone(prefs.travelManual),
    worked: clone(pay.worked),
    manualByMonth: clone(pay.manualByMonth),
    holidayManual: clone(pay.holidayManual || {}),
    showAd: prefs.showAd,
    theme: "system",
    accent: "teal",
  };
}

const storageKey = "calendar-kz-history-v2",
  pack = (h) => JSON.stringify({ format: "calendar-kz-local-v2", history: h });
let firstVisit = false;
let locked = false,
  committed = null,
  revision = 0;
try {
  const latest = localStorage.getItem(storageKey),
    raw = latest ?? localStorage.getItem("calendar-kz-history-v1");
  firstVisit = raw === null && localStorage.getItem("calendar-kz-2027-v1") === null &&
    localStorage.getItem("calendar-kz-guide") === null;
  history =
    raw === null
      ? decode(
          pack({ ...makeInitial(), schema: 2, days: {}, revision: 0, view: 1 }),
        )
      : decode(
          '{"format":"calendar-kz-local-v' +
            (latest === null ? "1" : "2") +
            '","history":' +
            raw +
            "}",
        );
  committed = clone(history);
  revision = history.revision;
} catch (e) {
  locked = true;
  history = { ...makeInitial(), schema: 2, days: {}, revision: 0, view: 1 };
  $("warning").textContent =
    "История не прочитана. Показан пример, запись заблокирована. Сохраните исходный JSON из резервных копий.";
  console.warn(e.message);
}
function alarms() {
  if (locked) return;
  const items = Object.entries(history.days)
    .filter(([, d]) => d.reminder)
    .map(([id, d]) => ({ id, ...d.reminder }));
  const status = window.NativeCalendar?.syncAlerts?.(
    JSON.stringify({ revision: history.revision, items }),
  );
  $("alarmState").textContent =
    status || "В браузере доступна запись без уведомлений.";
  $("enableAlerts").hidden = !window.NativeCalendar?.allowAlerts;
}
function persistHistory() {
  try {
    if (locked) throw Error("Запись заблокирована");
    const existing = localStorage.getItem(storageKey);
    if (existing !== null && JSON.parse(existing).revision !== revision)
      throw Error("История изменена. Перезапустите календарь.");
    const next = decode(pack({ ...history, revision: revision + 1 }));
    localStorage.setItem(storageKey, JSON.stringify(next));
    history = next;
    revision = next.revision;
    committed = clone(next);
  } catch (e) {
    if (committed) history = clone(committed);
    $("historyError").textContent = e.message;
    $("warning").textContent = "Изменения не сохранены. " + e.message;
    return false;
  }
  try {
    alarms();
  } catch {
    $("warning").textContent = "Напоминания не синхронизированы.";
  }
  return true;
}
function personalVersions() {
  return history.schedules.map((v) => ({
    ...v,
    value: {
      ...v.value,
      days: history.days,
      travelManual: history.travelManual,
    },
  }));
}
function hasSchedule() {
  return monthKey() >= history.start && !!asOf(history.schedules, monthKey());
}
function scheduleAt(m) {
  const v = m >= history.start ? asOf(history.schedules, m) : null;
  return v
    ? {
        ...defaultPrefs,
        ...v.value,
        forecast: true,
        days: history.days,
        travelManual: clone(history.travelManual || {}),
        showAd: history.showAd !== false,
      }
    : null;
}
function payAt(m) {
  const v = m >= history.start ? asOf(history.pays, m) : null;
  return v
    ? {
        ...payDefault,
        ...v.value,
        worked: clone(history.worked || {}),
        manualByMonth: clone(history.manualByMonth || {}),
        holidayManual: clone(history.holidayManual || {}),
      }
    : null;
}
function loadMonth() {
  prefs = scheduleAt(monthKey()) || {
    days: history.days,
    ...defaultPrefs,
    forecast:true,
    travelManual: clone(history.travelManual || {}),
    showAd: history.showAd !== false,
  };
  pay = payAt(monthKey()) || {
    ...payDefault,
    worked: clone(history.worked || {}),
    manualByMonth: clone(history.manualByMonth || {}),
    holidayManual: clone(history.holidayManual || {}),
  };
}
const applyTheme = window.calendarTheme;
function renderHistory() {
  const el = $("historyList");
  el.replaceChildren();
  for (const [kind, versions] of [
    ["График", history.schedules],
    ["Оплата", history.pays],
  ])
    for (const v of versions) {
      const d = document.createElement("div");
      d.className = "historyRecord";
      const text = document.createElement("span");
      text.textContent =
        kind +
        " с " +
        v.effective +
        " · " +
        (kind === "График"
          ? v.value.mode === "shift"
            ? v.value.on + "/" + v.value.off + " · " + v.value.hours + " ч"
            : v.value.mode === "six"
              ? "6/1"
              : "5/2"
          : v.value.rate === null
            ? "ставка не введена"
            : (v.value.kind === "salary" ? "оклад " : "ставка ") +
              money(v.value.rate));
      d.append(text);
      el.append(d);
    }
  $("undoHistory").disabled = !undoState;
}
function syncScheduleControls() {
  $("anchor").value = prefs.anchor;
  $("on").value = prefs.on;
  $("off").value = prefs.off;
  $("phase").value = prefs.phase;
  $("shiftHours").value = prefs.hours;
  $("shiftPause").value = prefs.pause ?? 0;
  $("travelOut").value = prefs.travelOut;
  $("travelBack").value = prefs.travelBack;
  syncPreset();
  syncHours();
}
function loadAccountEditor(){
  const pick=$("accountSelect"),rows=history.accounts||[];
  pick.replaceChildren(new Option("Новый период",""));
  rows.forEach((r,i)=>pick.add(new Option(r.begin+" — "+r.end,String(i))));
  const current=rows.findIndex(r=>r.begin.slice(0,7)<=monthKey()&&r.end.slice(0,7)>=monthKey());
  pick.value=current<0?"":String(current);
  $("accountPick").hidden=!rows.length;
  const show=()=>{
    const enabled=$("accountMode").checked;
    $("accountFields").hidden=!enabled;
    $("accountHint").textContent=!enabled&&pick.value!==""?"При сохранении этот период будет удалён. Для свободных месяцев вернётся обычная оценка.":enabled&&$("accountBegin").value<ACCOUNT_FROM?"Для начала до 08.06.2026 автоматический расчёт отключён.":"";
  };
  function select(){
    const r=pick.value===""?null:rows[+pick.value];
    const [a,b]=monthBounds(year,month);
    $("accountMode").checked=!!r;
    $("accountBegin").value=r?.begin??iso(a);
    $("accountEnd").value=r?.end??iso(b);
    $("accountNorm").value=r?.norm??"";
    $("accountOtRest").checked=!!r?.otRest;
    $("accountConfirm").checked=!!r?.confirmed;
    $("accountPaid").checked=!!r?.acceptPaid;
    show();
  }
  pick.onchange=select;
  $("accountMode").onchange=show;
  for(const id of ["accountBegin","accountEnd","accountNorm","accountPaid"])
    $(id).oninput=()=>{$("accountConfirm").checked=false;
      if(id==="accountBegin"||id==="accountEnd")$("accountOtRest").checked=false;
      show()};
  select();
}
function commitAccounts(next){
  const selected=$("accountSelect").value;
  const rows=[...(history.accounts||[])];
  if(!$("accountMode").checked&&selected==="")return;
  if(selected!==""){
    if(!$("accountMode").checked&&!confirm("Удалить учётный период? Дневные часы сохранятся."))throw Error("Удаление отменено.");
    rows.splice(+selected,1);
  }
  if($("accountMode").checked){
    rows.push({begin:$("accountBegin").value,end:$("accountEnd").value,
      norm:$("accountNorm").valueAsNumber,confirmed:$("accountConfirm").checked,acceptPaid:$("accountPaid").checked,...($("accountOtRest").checked?{otRest:true}:{})});
  }
  rows.sort((a,b)=>a.begin.localeCompare(b.begin));
  try{checkAccounts(rows,next.start)}catch(problem){
    $("periodSettings").open=$("payGroup").open=true;
    $("accountHint").textContent=problem.message;throw problem;
  }
  next.accounts=rows;
}
function accounting(key,paid,limit,p,rate){
  return monthOvertime({rows:history.accounts,month:key,today:kzDate(),
    scheduleFor:scheduleAt,payFor:payAt,paidFacts:history.worked,
    paid,limit,percent:p.period?.percent??0,rate});
}
function accountLines(ot){
  const lines=ot.scopeWarning?[ot.scopeWarning]:[];
  for(const r of ot.parts){
    lines.push("Суммированный учёт · "+r.begin+" — "+r.end+" · норма "+fmtNum.format(r.norm)+" ч");
    if(r.begin>=ACCOUNT_FROM&&r.end<"2028")lines.push("По табелю "+fmtNum.format(r.actual)+" ч · исключено "+fmtNum.format(r.excluded)+" ч · в расчёте "+fmtNum.format(r.qualifying)+" ч");
    lines.push((r.hours===null?"Сверхурочные не определены. ":"Сверхурочные "+fmtNum.format(r.hours)+" ч. ")+r.status);
    if(r.restHours)lines.push("Отдых по соглашению · минимум "+Math.round(r.restHours*60)+" мин.");
  }
  return lines;
}

function openEditor() {
  closeGuide();
  openPalette();
  loadMonth();
  drafting = true;
  loadAccountEditor();
  syncScheduleControls();
  syncPayControls();
  $("employmentStart").value = history.start;
  $("effectiveMonth").value = monthKey();
  showKZ();
  $("saveScheduleVersion").checked = false;
  $("savePayVersion").checked = false;
  $("confirmHistory").checked = false;
  $("historyError").textContent = "";
  $("cyclePreview").replaceChildren();
  $("haptics").checked = hapticOn();
  $("themeMode").value = history.theme || "system";
  $("accentMode").value = history.accent || "teal";
  renderHistory();
  document
    .querySelectorAll("#settingsDialog details")
    .forEach((el) => (el.open = false));
  $("settingsDialog").showModal();
  $("settingsDialog").scrollTop = 0;
  render();
}
function cancelEditor() {
  restoreAccent();
  drafting = false;
  loadMonth();
  applyTheme(history.theme, history.accent);
  $("settingsDialog").close();
  render();
}
function undoHistoryChange() {
  if (!undoState) return;
  const records = {
    days: history.days,
    view: history.view,
    worked: history.worked,
    manualByMonth: history.manualByMonth,
    travelManual: history.travelManual,
    holidayManual: history.holidayManual,
    showAd: history.showAd,
  };
  history = { ...undoState, ...records };
  if (!persistHistory()) return;
  undoState = null;
  cancelEditor();
}
function validateSchedule() {
  if (prefs.mode !== "shift") return true;
  const c = {
    anchor: $("anchor").value,
    on: Number($("on").value),
    off: Number($("off").value),
    phase: $("phase").value,
    hours: Number($("shiftHours").value),
    pause: $("shiftPause").valueAsNumber,
    travelOut: Number($("travelOut").value),
    travelBack: Number($("travelBack").value),
  };
  if (!shiftValid(c) || !shiftHoursValid(c.hours) || !travelValid(c))
    throw Error("Проверь график, часы и дорогу.");
  paidPlan(c.hours,c.pause);
  Object.assign(prefs, c);
  shiftPreview();
  return true;
}
function commitEditor() {
  try {
    const eff = $("effectiveMonth").value,
      start = $("employmentStart").value,
      confirmed = $("confirmHistory").checked;
    if (
      !validMonth(eff) ||
      !validMonth(start) ||
      eff < start ||
      eff < "1991-01" ||
      start < "1991-01"
    )
      throw Error("Выбери корректный месяц не раньше начала работы.");
    if (start !== history.start && !confirmed)
      throw Error("Подтверди изменение даты начала истории.");
    if (
      ($("saveScheduleVersion").checked || $("savePayVersion").checked) &&
      eff < kzDate().slice(0, 7) &&
      !confirmed
    )
      throw Error("Подтверди добавление или изменение прошлой записи.");
    const next = clone(history);
    next.start = start;
    commitAccounts(next);
    if ($("saveScheduleVersion").checked) {
      validateSchedule();
      next.schedules = versionUpsert(
        history.schedules,
        eff,
        scheduleSnapshot(prefs),
        confirmed,
      );
    }
    if ($("savePayVersion").checked) {
      for(const id of ["periodDay","ownNorm","extraPercent"]){
        if(!$(id).checkValidity()){
          $("payGroup").open=$("periodSettings").open=true;
          $(id).reportValidity();return;
        }
      }
      readPay();
      checkDuplicates(pay);
      if (pay.rate !== null && !moneyValid(pay.rate))
        throw Error("Некорректная ставка.");
      const prior = asOf(history.pays, eff);
      if (
        prior &&
        (prior.value.rate !== pay.rate || prior.value.kind !== pay.kind) &&
        pay.indexBase === prior.value.indexBase
      )
        pay.indexBase = eff;
      taxOptions(pay.kz);
      next.pays = versionUpsert(history.pays, eff, paySnapshot(pay), confirmed);
      next.manualByMonth = clone(history.manualByMonth);
      if (pay.hoursMode === "manual")
        next.manualByMonth[eff] = pay.manualByMonth[monthKey()];
    }
    if(!paletteValid())return;
    if(!$("accentHex").checkValidity()){
      $("accentHex").closest("details").open=true;
      $("accentHex").reportValidity();
      return;
    }
    next.theme = $("themeMode").value;
    next.accent = $("accentMode").value;
    decode(pack(next));
    undoState = clone(history);
    history = next;
    if (!persistHistory()) {
      history = undoState;
      undoState = null;
      throw Error("Сохранение не выполнено.");
    }
    try {
      saveIfChanged();
      saveAccent();
      localStorage.setItem("calendar-haptics", String($("haptics").checked));
    } catch {}
    drafting = false;
    applyTheme(history.theme, history.accent);
    $("settingsDialog").close();
    loadMonth();
    render();
  } catch (e) {
    $("historyError").textContent = e.message;
    if (/Проверь график/.test(e.message)) {
      $("shiftError").textContent = "Проверьте дату, дни работы и отдыха (1–180), часы и дорогу.";
      $("on").closest("details").open = true;
      $("shiftError").scrollIntoView({block:"center"});
    }
    if (/Перерыв|перерыв/.test(e.message)) {
      $("shiftError").textContent=e.message;
      $("shiftPause").closest("details").open=true;
      $("shiftPause").focus();
    }
    if (/Подтвер|начала работы/.test(e.message)) {
      $("confirmHistory").closest("details").open = true;
      $("confirmHistory").scrollIntoView({ block: "center" });
    }
  }
}
const monthNames = [
    "Январь",
    "Февраль",
    "Март",
    "Апрель",
    "Май",
    "Июнь",
    "Июль",
    "Август",
    "Сентябрь",
    "Октябрь",
    "Ноябрь",
    "Декабрь",
  ],
  monthKey = () => year + "-" + String(month + 1).padStart(2, "0");
function scheduled(m, c = prefs) {
  const [a, b] = monthBounds(year, m);
  const official = standardMode(c.mode)
    ? balance(m, c.mode, c.week, year)
    : null;
  if(c.mode==="shift"){
    try{return weekdayPlan(a,b,c)}
    catch(e){if(!drafting)throw e;return NaN}
  }
  return personalPlan(
    a,
    b,
    c,
    official?.hours ?? NaN,
  );
}
// Display only. Never substitute predicted hours for a legal payroll norm.
function weekdayPlan(a,b,c) {
  let hours = 0;
  for (let t = a; t <= b; t += 86400000)
    hours += scheduledDailyHours(t, c.mode, c);
  return actualHours(hours,0);
}
function renderAnnual() {
  let n = 0,
    h = 0,
    covered = 0;
  const rows = [];
  for (let m = 0; m < 12; m++) {
    const key = year + "-" + String(m + 1).padStart(2, "0"),
      c = scheduleAt(key),
      [a, b] = monthBounds(year, m);
    let days = null,
      hrs = null;
    if (c) {
      const r = summarize(a, b, c.mode, c);
      days =
        standardMode(c.mode) && !SUPPORTED_YEARS.includes(year)
          ? balance(m, c.mode, c.week, year)?.days
          : r.work;
      hrs = scheduled(m, c);
      if (year > 2027 && standardMode(c.mode)) {
        days = r.work;
        hrs = weekdayPlan(a,b,c);
      }
      if (Number.isFinite(days) && Number.isFinite(hrs)) {
        n += days;
        h += hrs;
        covered++;
      }
    }
    const tr = document.createElement("tr");
    for (const v of [
      monthNames[m],
      Number.isFinite(days) ? days : "—",
      Number.isFinite(hrs) ? fmtNum.format(hrs) : "—",
    ]) {
      const td = document.createElement("td");
      td.textContent = v;
      tr.append(td);
    }
    rows.push(tr);
  }
  $("annualRows").replaceChildren(...rows);
  $("annualDaysLabel").textContent = "Дни / смены";
  $("annualSummary").textContent =
    (year > 2027 ? "План ≈ · без официальной нормы · " : "") + year +
    " · " +
    n +
    " дн./смен · " +
    fmtNum.format(h) +
    " ч · заполнено " +
    covered +
    "/12 месяцев";
}
function savePay() {
  if (drafting) return;
  if (history) {
    history.worked = clone(pay.worked);
    history.manualByMonth = clone(pay.manualByMonth);
    history.holidayManual = clone(pay.holidayManual || {});
    persistHistory();
  }
}
function syncManualHours() {
  const v = pay.manualByMonth[monthKey()];
  $("manualHours").value = Number.isFinite(v) ? v : "";
}
function readPay() {
  if (drafting) $("savePayVersion").checked = true;
  const manual = $("manualHours").value;
  pay.manualByMonth[monthKey()] = manual === "" ? null : Number(manual);
  Object.assign(pay, {
    period:{anchor:$("periodDay").valueAsNumber,limit:$("ownNorm").value===""?null:$("ownNorm").valueAsNumber,
      percent:$("payKind").value==="hour"?$("extraPercent").valueAsNumber:0},
    kz: readKZ(),
    kind: $("payKind").value,
    rate: $("payRate").value === "" ? null : Number($("payRate").value),
    hoursMode: $("payHoursMode").value,
    prorate: $("prorate").checked,
    basis: $("payBasis").value,
    annual: $("projectYear").checked,
    holidayEnabled: $("holidayPremium").checked,
    restEnabled: $("restPremium").checked,
    weekendEnabled: $("weekendPremium").checked,
    multiplier: Number($("premiumMultiplier").value),
    compensation: $("compensation").value,
    salaryRateMode: $("salaryRateMode").value,
    premiumRate:
      $("premiumRate").value === "" ? null : Number($("premiumRate").value),
    indexEnabled: $("indexEnabled").checked,
    indexPercent:
      $("indexPercent").value === "" ? null : Number($("indexPercent").value),
    indexBase: $("indexBase").value,
    addons: [],
    deductions: [],
  });
  for (const el of $("addons").querySelectorAll(".addon")) {
    const value = el.querySelector(".addonValue").value;
    pay.addons.push({
      name: el.querySelector(".addonName").value,
      type: el.querySelector(".addonType").value,
      value: value === "" ? null : Number(value),
      enabled: el.querySelector(".addonOn").checked,
    });
  }
  for (const el of $("deductions").querySelectorAll(".deduction")) {
    const value = el.querySelector(".deductionValue").value;
    pay.deductions.push({
      name: el.querySelector(".deductionName").value,
      type: el.querySelector(".deductionType").value,
      basis: el.querySelector(".deductionBasis").value,
      value: value === "" ? null : Number(value),
      enabled: el.querySelector(".deductionOn").checked,
    });
  }
  savePay();
  renderPay();
}
function addDeduction(
  a = {
    name: "Прочее удержание",
    type: "percent",
    basis: "gross",
    value: 0,
    enabled: true,
  },
) {
  const el = document.createElement("div");
  el.className = "addon deduction";
  el.innerHTML =
    '<div class="addon-head"><input class="deductionName" type="text" maxlength="60" aria-label="Название удержания"><button type="button" class="delete" aria-label="Удалить удержание">×</button></div><div class="twocol"><label>Тип<select class="deductionType"><option value="percent">%</option><option value="fixed">₸</option></select></label><label>Значение<input class="deductionValue" type="number" min="0" step="0.01" inputmode="decimal"></label></div><label>Основа процента<select class="deductionBasis"><option value="gross">Все начисления</option><option value="after">После обязательных</option><option value="base">Базовая сумма</option></select></label><label class="switch"><input class="deductionOn" type="checkbox"> Учитывать</label>';
  el.querySelector(".deductionName").value = a.name;
  el.querySelector(".deductionType").value = a.type;
  el.querySelector(".deductionValue").value = Number.isFinite(a.value)
    ? a.value
    : "";
  el.querySelector(".deductionBasis").value = a.basis;
  el.querySelector(".deductionOn").checked = a.enabled === true;
  el.querySelector(".delete").addEventListener("click", () => {
    el.remove();
    readPay();
  });
  el.addEventListener("input", readPay);
  el.addEventListener("change", readPay);
  const wrap = document.createElement("details"),
    title = document.createElement("summary");
  wrap.append(title, el);
  function refresh() {
    const get = (k) => el.querySelector(".deduction" + k),
      pct = get("Type").value === "percent";
    get("Basis").parentElement.hidden = !pct;
    title.textContent =
      get("Name").value +
      " · " +
      (get("On").checked ? get("Value").value + (pct ? "%" : " ₸") : "выкл.");
  }
  el.addEventListener("input", refresh);
  el.addEventListener("change", refresh);
  refresh();
  wrap.open = drafting && $("settingsDialog").open;
  el.querySelector(".delete").addEventListener("click", () => wrap.remove());
  $("deductions").append(wrap);
}
function addRow(
  a = { name: "Премия", type: "fixed", value: 0, enabled: true },
) {
  const el = document.createElement("div");
  el.className = "addon";
  el.innerHTML =
    '<div class="addon-head"><input class="addonName" type="text" maxlength="60" aria-label="Название доплаты"><button type="button" class="delete" aria-label="Удалить доплату">×</button></div><div class="twocol"><label>Тип<select class="addonType"><option value="fixed">₸</option><option value="percent">%</option></select></label><label>Значение<input class="addonValue" type="number" min="0" step="0.01" inputmode="decimal"></label></div><label class="switch"><input class="addonOn" type="checkbox"> Учитывать</label>';
  el.querySelector(".addonName").value = a.name;
  el.querySelector(".addonType").value = a.type;
  el.querySelector(".addonValue").value = Number.isFinite(a.value)
    ? a.value
    : "";
  el.querySelector(".addonOn").checked = a.enabled === true;
  el.querySelector(".delete").addEventListener("click", () => {
    el.remove();
    readPay();
  });
  el.addEventListener("input", readPay);
  el.addEventListener("change", readPay);
  $("addons").append(el);
}
function syncPayControls() {
  syncKZ();
  $("addons").replaceChildren();
  $("deductions").replaceChildren();
  $("periodDay").value=pay.period?.anchor ?? 1;
  $("ownNorm").value=pay.period?.limit ?? "";
  $("extraPercent").value=pay.period?.percent ?? 0;
  $("payKind").value = pay.kind;
  $("payRate").value = Number.isFinite(pay.rate) ? pay.rate : "";
  $("payHoursMode").value = pay.hoursMode;
  syncManualHours();
  $("prorate").checked = !!pay.prorate;
  $("payBasis").value = pay.basis;
  $("projectYear").checked = !!pay.annual;
  $("holidayPremium").checked = !!pay.holidayEnabled;
  $("restPremium").checked = !!pay.restEnabled;
  $("weekendPremium").checked = !!pay.weekendEnabled;
  $("premiumMultiplier").value = pay.multiplier;
  $("compensation").value = pay.compensation;
  $("salaryRateMode").value = pay.salaryRateMode;
  $("premiumRate").value = Number.isFinite(pay.premiumRate)
    ? pay.premiumRate
    : "";
  $("indexEnabled").checked = pay.indexEnabled;
  $("indexPercent").value = Number.isFinite(pay.indexPercent)
    ? pay.indexPercent
    : "";
  $("indexBase").value = pay.indexBase;
  for (const d of pay.deductions) addDeduction(d);
  for (const a of pay.addons) addRow(a);
}
function initPay() {
  syncPayControls();
  $("addDeduction").addEventListener("click", () => {
    if ($("deductions").children.length < 30) {
      addDeduction();
      readPay();
    }
  });
  for (const id of [
    "periodDay","ownNorm","extraPercent",
    "payKind",
    "payRate",
    "payHoursMode",
    "manualHours",
    "prorate",
    "payBasis",
    "projectYear",
    "holidayPremium",
    "restPremium",
    "weekendPremium",
    "premiumMultiplier",
    "compensation",
    "salaryRateMode",
    "premiumRate",
    "indexEnabled",
    "indexPercent",
    "indexBase",
  ]) {
    $(id).addEventListener("input", readPay);
    $(id).addEventListener("change", readPay);
  }
  $("addAddon").addEventListener("click", () => {
    if ($("addons").children.length < 30) {
      addRow();
      readPay();
    }
  });
}
function getPayNorm(m, c = prefs, p = pay) {
  const b = p.basis || "std40";
  return standardMode(c.mode)
    ? (balance(m, c.mode, c.week, year)?.hours ?? null)
    : (balance(
        m,
        b.startsWith("six") ? "six" : "std",
        b.endsWith("36") ? 36 : 40,
        year,
      )?.hours ?? null);
}
function showKZ() {
  $("premiumState").textContent = [
    $("holidayPremium"),
    $("restPremium"),
    $("weekendPremium"),
  ].some((x) => x.checked)
    ? $("compensation").value === "rest"
      ? "· отдых"
      : "· ×" + $("premiumMultiplier").value
    : "· выкл.";
  const key = $("effectiveMonth").value || monthKey(),
    y = +key.slice(0, 4),
    ok = y === 2026 || y === 2027;
  $("standard").disabled = !ok;
  $("scope").textContent = ok
    ? "Для работника-резидента РК на стандартных условиях. Включение подтверждает выбор · " +
      y
    : "Только ручные удержания · " + y;
  $("standardFields").hidden = !ok || !$("standard").checked;
  $("ipnFields").hidden = !$("ipn").checked;
  $("prior").hidden = key.endsWith("-01");
  $("limits").textContent =
    "МРП " +
    money(y === 2026 ? 4325 : 4693) +
    " · МЗП " +
    money(y === 2026 ? 85000 : 110000) +
    ". Пределы базы ОПВ и ВОСМС — 50 и 20 МЗП.";
  const child = $("children").value;
  $("customField").hidden = !["percent", "fixed"].includes(child);
  $("customUnit").textContent = child === "percent" ? "Процент, %" : "Сумма, ₸";
  $("confirmedField").hidden = ["fixed", "0"].includes(child);
  $("premiumMultiplier").hidden = $("multChoice").value !== "custom";
}
function syncKZ() {
  const v = taxOptions(pay.kz);
  for (const k of ["standard", "opv", "medical", "ipn", "relief"])
    $(k).checked = v[k];
  $("children").value = v.children;
  $("confirmed").value = v.confirmed ?? "";
  $("custom").value = v.custom;
  $("ytd").value = v.period === monthKey() ? (v.ytd ?? "") : "";
  $("multChoice").value = [1.5, 2].includes(pay.multiplier)
    ? String(pay.multiplier)
    : "custom";
  showKZ();
}
function readKZ() {
  showKZ();
  const v = {},
    key = $("effectiveMonth").value || monthKey();
  for (const k of ["standard", "opv", "medical", "ipn", "relief"])
    v[k] = !$(k).disabled && $(k).checked;
  v.children = $("children").value;
  v.custom = $("customField").hidden ? 0 : $("custom").valueAsNumber;
  v.confirmed =
    $("confirmedField").hidden || !$("confirmed").value
      ? null
      : $("confirmed").valueAsNumber;
  v.period = key;
  v.ytd =
    key.endsWith("-01") || !$("ytd").value ? null : $("ytd").valueAsNumber;
  return v;
}
function setupV7() {
  for (const [button, id] of [
    ["chooseSchedule", "scheduleGroup"],
    ["editPay", "payGroup"],
    ["backupShortcut", "backupGroup"],
  ]) {
    $(button).onclick = () => {
      openEditor();
      $(id).open = true;
      $(id).scrollIntoView({ block: "nearest" });
    };
  }
  $("themeMode").onchange = () =>
    applyTheme($("themeMode").value, $("accentMode").value, false);
  $("accentMode").onchange = () =>
    applyTheme($("themeMode").value, $("accentMode").value, false);

  $("effectiveMonth").onchange = () => {
    $("ytd").value = "";
    $("manualHours").value =
      history.manualByMonth[$("effectiveMonth").value] ?? "";
    showKZ();
  };
  $("kzForm").oninput = readPay;
  $("kzForm").onchange = readPay;
  $("multChoice").onchange = () => {
    if ($("multChoice").value !== "custom")
      $("premiumMultiplier").value = $("multChoice").value;
    readPay();
  };
  for (const b of document.querySelectorAll("[data-extra]"))
    b.onclick = () => {
      if ($("deductions").children.length >= 30) return;
      addDeduction({
        name: b.dataset.extra,
        type: b.dataset.extra === "Аванс" ? "fixed" : "percent",
        basis: "gross",
        value: 0,
        enabled: true,
      });
      readPay();
    };
  $("toPremium").onclick = () => {
    const el = $("holidayPremium").closest("details");
    el.closest(".settingsGroup").open = true;
    el.open = true;
    requestAnimationFrame(() => el.scrollIntoView({ block: "start" }));
  };
  for (const group of document.querySelectorAll(
    "#settingsDialog > .settingsGroup",
  ))
    group.ontoggle = () => {
      if (group.open)
        for (const other of document.querySelectorAll(
          "#settingsDialog > .settingsGroup",
        ))
          if (other !== group) other.open = false;
    };
}
function checkDuplicates(p) {
  const v = p.kz;
  if (!v) return;
  const reserved = [];
  if (v.standard) {
    if (v.opv) reserved.push("опв");
    if (v.ipn) reserved.push("ипн", "подоходный налог");
    if (v.medical) reserved.push("восмс", "осмс");
  }
  if (v.children !== "0") reserved.push("алименты");
  for (const row of p.deductions)
    if (
      row.enabled &&
      reserved.some((n) =>
        new RegExp("^" + n + "($|[^а-я])", "i").test(row.name.trim()),
      )
    )
      throw Error(
        "Повтор удержания «" +
          row.name +
          "». Отключите ручную или автоматическую строку.",
      );
}
function calcPeriod(m, c, p, previous) {
  checkDuplicates(p);
  const key = year + "-" + String(m + 1).padStart(2, "0"),
    salary = p.kind === "salary",
    manual = p.hoursMode === "manual";
  const account=accounting(key,null,null,p,null);
  if(account.cashPending)return {ot:account,partial:true,cashPending:true,cumulative:null,gross:null,total:null,net:null};
  if (p.rate === null) throw Error("Укажите ставку или оклад для расчёта.");
  const norm = getPayNorm(m, c, p),
    idx = indexedRate(
      p.rate,
      p.indexEnabled,
      p.indexPercent,
      p.indexBase,
      year,
      m,
    );
  const active = p.holidayEnabled || p.restEnabled || p.weekendEnabled;
  const rate =
    !active || p.compensation === "rest"
      ? 0
      : !salary
        ? idx.rate
        : p.salaryRateMode === "norm"
          ? norm > 0
            ? idx.rate / norm
            : null
          : p.premiumRate;
  if (!Number.isFinite(rate))
    throw Error("Выберите ставку для праздничных смен.");
  const adj = premiumCalc(...monthBounds(year, m), c.mode, c, p, rate),
    pr = active ? adj : null;
  const hrs = manual
    ? p.manualByMonth[key]
    : actualHours(scheduled(m, c), adj.adjust);
  if (manual && pr?.hours && (!Number.isFinite(hrs) || pr.hours > hrs))
    throw Error("Проверьте часы смен и месячный итог.");
  const r = payEstimate({
    kind: p.kind,
    rate: idx.rate,
    hours: salary && !p.prorate ? 0 : hrs,
    norm,
    prorate: salary && p.prorate,
    addons: p.addons,
  });
  const ot=account.summed?account:accounting(key,hrs,p.period?.limit??norm,p,salary?null:idx.rate);
  const ded = payroll(
    r.total + adj.extra + ot.extra,
    r.base,
    p.deductions,
    p.kz,
    key,
    previous,
  );
  if(ot.parts.some(r=>r.hours===null||r.hours>0&&!r.extra))ded.partial=true;
  if (pr?.blocked || pr?.unverified) {
    ded.cumulative = null;
    ded.partial = true;
  }
  return { ...ded, hrs, norm, idx, r, pr, ot };
}
function estimateForMonth(m, c, p) {
  let previous = null;
  if (p.kz?.standard && p.kz.ipn)
    for (let j = 0; j < m; j++) {
      const key = year + "-" + String(j + 1).padStart(2, "0");
      try {
        previous = calcPeriod(
          j,
          scheduleAt(key),
          payAt(key),
          previous,
        ).cumulative;
      } catch {
        previous = null;
      }
    }
  return calcPeriod(m, c, p, previous);
}
function displayPay(out) {
  const money = (n) => fx?.(n) ?? fmtNum.format(n) + " ₸";
  $("payMonth").textContent = monthNames[month] + " " + year+(year>2027?" · прогноз":"");
  const z = estimateForMonth(month, prefs, pay),
    { hrs, norm, idx, pr, r } = z;
  if(z.cashPending){
    for(const text of accountLines(z.ot))out.append(element("p",text,"fine"));
    const warning=element("p","Денежный итог не определён. Расчёт неполный.","warning");
    warning.setAttribute("role","status");out.append(warning);return;
  }
  const hours = (n) => (Number.isFinite(n) ? fmtNum.format(n) + " ч" : "—");
  $("payMonth").textContent =
    (pay.hoursMode === "manual" ? "Введено " : "По графику с отметками ") +
    hours(hrs) +
    (year>2027?" · прогноз нормы ":" · офиц. норма ") +
    hours(norm) + (!z.ot.summed&&pay.period?.limit!=null?" · своя норма для переработки "+hours(pay.period.limit):"");
  const line = (el, t, tag = "p") => {
    const a = document.createElement(tag);
    a.textContent = t;
    el.append(a);
    return a;
  };
  if(year>2027){
    line(out,"Предварительно · налоговые правила года не загружены. Проверьте ручные удержания.");
    const key=monthKey();
    if(!drafting&&edition.previous&&edition.previous!==edition.current&&
       edition.versions.slice(edition.previous.revision).some(v=>v.changed.some(k=>k.startsWith(key)))){
      try{
        const old=usingEdition(edition.previous,()=>estimateForMonth(month,prefs,pay));
        if(old.net!==z.net||old.gross!==z.gross){
          const msg=line(out,"После уточнения календаря за "+key+" начислено "+fmtNum.format(old.gross)+" → "+fmtNum.format(z.gross)+" ₸, на руки "+fmtNum.format(old.net)+" → "+fmtNum.format(z.net)+" ₸. Личные записи сохранены.");
          msg.setAttribute("role","status");msg.className="warning";
        }
      }catch{line(out,"Календарь обновлён. Прежнюю сумму сравнить не удалось.")}
    }
  }
  for (const [label, n] of [
    ["Начислено", z.gross],
    ["Удержания", z.total],
    ["На руки", z.net],
  ]) {
    const row = line(out, label, "div");
    row.className = "amount";
    line(row, money(n), "strong");
  }
  if(z.ot.summed){
    for(const s of accountLines(z.ot))line(out,s);
    if(z.ot.extra)line(out,"Доплата при закрытии · +"+money(z.ot.extra));
  }else if(z.ot.extra)line(out,"Обычный план · "+hours(z.ot.hours)+" сверх нормы · +"+money(z.ot.extra)+" · возможны пересечения с надбавками");
  if (pr)
    line(
      out,
      "Праздники и выходные · " + hours(pr.hours) + " · +" + money(pr.extra),
    );
  line(
    out,
    (z.partial
      ? "Неполная оценка"
      : z.standard
        ? "Стандарт Казахстана · оценка"
        : "Ручной режим · оценка") + " · сверяйте расчётный лист",
  ).className = "fine";
  const more = document.createElement("details");
  out.append(more);
  line(more, "Детали расчёта", "summary");
  line(more, "Основная оплата · " + money(r.base));
  if (fx?.(0)) {
    line(
      more,
      (pay.kind === "hour" ? "Ставка / ч" : "Оклад") + " · " + money(idx.rate),
    );
    if (hrs > 0) {
      const avg = (period, count) =>
        line(
          more,
          period +
            " · начислено " +
            fx(z.gross, count) +
            " · на руки " +
            fx(z.net, count),
        );
      avg("В среднем за час", hrs);
      if (pay.hoursMode !== "manual") {
        let days = 0;
        const [a, b] = monthBounds(year, month);
        for (let t = a; t <= b; t += 86400000)
          if (
            (history.worked[iso(t)] ??
              scheduledDailyHours(t, prefs.mode, prefs)) > 0
          )
            days++;
        if (days) avg("В среднем за рабочий день (" + days + ")", days);
      }
    }
    line(more, "На руки в тенге · " + fmtNum.format(z.net) + " ₸");
  }
  if (pay.indexEnabled)
    line(
      more,
      "Ставка с индексацией · " + money(idx.rate) + " (" + idx.count + ")",
    );
  for (const a of r.details) line(more, a.name + " · +" + money(a.amount));
  if (pr)
    line(
      more,
      "Праздники " +
        hours(pr.holiday) +
        " · личные выходные " +
        hours(pr.rest) +
        " · договорные сб/вс " +
        hours(pr.contract) +
        (pay.compensation === "rest"
          ? " · другой отдых"
          : " · ×" + pay.multiplier) +
        (pr.blocked ? " · пропущено спорных дат " + pr.blocked : "") +
        (pr.unverified ? " · прогноз и личные отметки" : ""),
    );
  if (z.partial && z.standard && pay.kz.ipn && z.before === null)
    line(
      out,
      "Не хватает базы ИПН с января. Уточните её в «Удержаниях».",
    ).className = "fine";
  if (z.standard && pay.kz.ipn)
    line(
      more,
      "Вычет " +
        money(z.relief) +
        " · база до месяца " +
        (z.before === null ? "неизвестна, расчёт от нуля" : money(z.before)),
    );
  for (const d of z.details)
    line(
      more,
      d.name +
        " " +
        d.nominal +
        " · −" +
        money(d.amount) +
        " · " +
        fmtNum.format(d.effective) +
        "% начислений" +
        (d.nominal === "фикс." ? "" : " · база " + money(d.basis)),
    );
  if (pay.annual) {
    let g = 0,
      n = 0,
      count = 0,
      partial = false,
      prev = null;
    for (let m = 0; m < 12; m++) {
      const key = year + "-" + String(m + 1).padStart(2, "0");
      try {
        const a = calcPeriod(m, scheduleAt(key), payAt(key), prev);
        if(a.cashPending){line(more,"Годовой итог недоступен. Проверьте учётный период за "+key+".");return;}
        prev = a.cumulative;
        partial = partial || a.partial;
        g += Math.round(a.gross * 100);
        n += Math.round(a.net * 100);
        count++;
      } catch {
        prev = null;
      }
    }
    line(
      more,
      "Год (" +
        count +
        "/12 мес.) · начислено " +
        money(g / 100) +
        " · на руки " +
        money(n / 100) +
        (partial || count < 12 ? " · неполная оценка" : ""),
    );
  }
}
// Cross-month windows are an independent hourly breakdown, never a second
// payroll run. Reuse each month’s version and its own indexed rate.
function renderWindow(){
  const el=$("periodBody");
  el.replaceChildren();
  $("periodInfo").hidden=!hasSchedule();
  if(!hasSchedule())return;
  const line=text=>el.append(element("p",text,"fine"));
  const hours=h=>fmtNum.format(h)+" ч";
  const nextKey=iso(Date.UTC(year,month+1,1)).slice(0,7);
  const start=pay.period?.anchor??1;
  const next=nextKey>"2100-12"?start:(payAt(nextKey)?.period?.anchor??1);
  const [from,to]=payWindow(year,month,start,next);
  const date=t=>new Date(t).toLocaleDateString("ru-RU",{timeZone:"UTC"});
  const outside=to>Date.UTC(2101,0,1);
  const custom=start!==1||next!==1;
  $("periodTitle").textContent=custom?date(from)+" – "+date(to-86400000):"Часы и переработка";
  let paid=0,cents=0,canSum=true,forecast=false,pauses=0;
  if(!outside){
    for(let a=from;a<to;){
      const d=new Date(a),y=d.getUTCFullYear(),m=d.getUTCMonth();
      const key=iso(a).slice(0,7), c=scheduleAt(key),p=payAt(key);
      const end=Math.min(to,Date.UTC(y,m+1,1));
      if(!c||!p||p.hoursMode==="manual"){canSum=false;break}
      let minutes=0;
      for(let t=a;t<end;t+=86400000){
        const fact=history.worked[iso(t)],plan=scheduledDailyHours(t,c.mode,c);
        if(plan==null&&fact==null){canSum=false;break}
        if(c.mode==="shift"&&classify(t,c.mode,c).travel!=="none"&&fact>0){canSum=false;break}
        minutes+=Math.round((fact??plan)*60);
        if(fact==null)pauses+=Math.round(((attendance(t,c.mode,c)??0)-plan)*60);
      }
      if(!canSum)break;
      forecast ||= y>2027;
      paid+=minutes;
      if(p.kind!=="hour"||p.rate==null)cents=null;
      else if(cents!==null){
        const rate=indexedRate(p.rate,p.indexEnabled,p.indexPercent,p.indexBase,y,m).rate;
        cents+=Math.round(payEstimate({kind:"hour",rate,hours:minutes/60}).base*100);
      }
      a=end;
    }
    if(canSum){
      line((forecast?"Предварительно · ":"")+"К оплате по плану с фактами · "+hours(paid/60));
      if(pauses)line("Вычтено из плана · "+pauses+" мин. Оплаченный факт без повторного вычета.");
      if(custom){
        if(cents!==null)line("По часовым ставкам · "+(fx?.(cents/100)??money(cents/100)));
        line("До надбавок и удержаний. Оклад, надбавки и налоги считаются за календарный месяц. Суммы не складываются.");
      }
    }else line("Разбивка периода недоступна без данных по дням.");
  }else line("За пределами календаря.");
  const limit=pay.period?.limit??getPayNorm(month);
  const total=pay.hoursMode==="manual"?pay.manualByMonth[monthKey()]:
    actualHours(year>2027&&standardMode(prefs.mode)?weekdayPlan(...monthBounds(year,month),prefs):scheduled(month),
    premiumCalc(...monthBounds(year,month),prefs.mode,prefs,pay,0).adjust);
  const ot=accounting(monthKey(),total,limit,pay,null);
  if(ot.summed){
    for(const s of accountLines(ot))line(s);
    line("Ст. 75 п. 10 ТК РК. В затронутых месяцах обычный план сверх нормы не начисляется.");
    return;
  }
  line(monthNames[month]+" · "+(pay.period?.limit!=null?"своя норма":year>2027?"прогноз нормы":"официальная норма")+" · "+(limit==null?"—":hours(limit)));
  line(ot.hours==null?"Переработка не определена":"Обычный план за месяц · "+hours(ot.hours)+" · доплата "+(pay.period?.percent??0)+" %");
  line("Оценка по оплачиваемым часам, включая оплаченные праздники. Не расчёт по ст. 75.");
}
function renderPay() {
  $("extraPercent").disabled=pay.kind!=="hour";
  $("basisWrap").hidden=prefs.mode!=="shift";
  try{renderWindow()}catch(e){$("periodBody").textContent=e.message}
  const salary = pay.kind === "salary",
    manual = pay.hoursMode === "manual",
    prorate = salary && pay.prorate,
    premOn = pay.holidayEnabled || pay.restEnabled || pay.weekendEnabled;
  $("rateLabel").textContent = salary ? "Оклад, ₸/мес." : "Ставка, ₸/ч";
  $("prorateWrap").hidden = !salary;

  $("salaryRateWrap").hidden = !(salary && premOn);
  $("manualHoursWrap").hidden = !manual;
  const out = $("payOutput");
  out.replaceChildren();
  if (!drafting && !hasSchedule()) {
    $("payMonth").textContent = monthKey() + " · история не введена";
    out.textContent = "Добавь график и оплату с нужного месяца в настройках.";
    return;
  }
  try {
    displayPay(out);
  } catch (e) {
    out.textContent = pay.rate === null ? "Ставка не задана" : e.message;
  }
}
let pendingBackup = null;
function stageBackup(text) {
  try {
    const h = decode(text);
    pendingBackup = h;
    $("backupPreview").textContent =
      "Начало " +
      h.start +
      " · версий графика " +
      h.schedules.length +
      " · оплаты " +
      h.pays.length +
      " · ручных часов " +
      Object.keys(h.worked).length +
      " · поездок " +
      Object.keys(h.travelManual).length +
      " · ручных праздников " +
      Object.keys(h.holidayManual).length +
      " · учётных периодов " + (h.accounts?.length||0) + " · дней с правками " +
      Object.keys(h.days).length +
      " · напоминаний " +
      Object.values(h.days).filter((d) => d.reminder).length;
    $("backupConfirm").checked = false;
    $("backupImport").disabled = true;
    $("backupStatus").textContent = "Проверь описание, затем подтверди замену.";
  } catch (e) {
    pendingBackup = null;
    $("backupPreview").textContent = "";
    $("backupConfirm").checked = false;
    $("backupImport").disabled = true;
    $("backupStatus").textContent = e.message;
  }
}
window.acceptLocalBackup = stageBackup;
$("backupExport").addEventListener("click", () => {
  try {
    const text = pack(history);
    decode(text);
    const name = "calendar-kz-backup-" + kzDate() + ".json";
    if (
      window.NativeCalendar &&
      typeof window.NativeCalendar.exportBackup === "function"
    ) {
      window.NativeCalendar.exportBackup(name, text);
      return;
    }
    const url = URL.createObjectURL(
      new Blob([text], { type: "application/json" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    $("backupStatus").textContent = "Резервная копия скачана.";
  } catch (e) {
    $("backupStatus").textContent = e.message;
  }
});
$("backupFile").addEventListener("change", async (e) => {
  const file = e.target.files?.[0];
  if (!file) return;
  if (file.size > 1048576) {
    stageBackup("");
    $("backupStatus").textContent = "Файл больше 1 МБ.";
    return;
  }
  try {
    stageBackup(await file.text());
  } catch (err) {
    $("backupStatus").textContent = "Не удалось прочитать файл.";
  }
});
$("backupConfirm").addEventListener(
  "change",
  () =>
    ($("backupImport").disabled = !(
      pendingBackup && $("backupConfirm").checked
    )),
);
$("backupImport").addEventListener("click", () => {
  if (!pendingBackup || !$("backupConfirm").checked) return;
  const prior = history;
  history = clone(pendingBackup);
  if (!persistHistory()) {
    history = prior;
    $("backupStatus").textContent = "Сохранение не выполнено.";
    return;
  }
  undoState = null;
  clearRangeUndo();
  importUndo = prior;
  $("rollback").hidden = false;
  pendingBackup = null;
  drafting = false;
  applyTheme(history.theme, history.accent);
  loadMonth();
  syncScheduleControls();
  syncPayControls();
  renderHistory();
  $("backupConfirm").checked = false;
  $("backupImport").disabled = true;
  $("backupStatus").textContent =
    "Импортировано и сохранено локально. Черновик настроек сброшен.";
  $("settingsDialog").close();
  render();
});
if (
  window.NativeCalendar &&
  typeof window.NativeCalendar.importBackup === "function"
) {
  $("backupFile").hidden = true;
  $("backupFileLabel").hidden = true;
  $("backupNativeOpen").hidden = false;
  $("backupNativeOpen").addEventListener("click", () =>
    window.NativeCalendar.importBackup(),
  );
}
for (let y = 1991; y <= 2100; y++) {
  const opt = document.createElement("option");
  opt.value = String(y);
  opt.textContent = String(y);
  $("yearSelect").append(opt);
}
for (let m = 0; m < 12; m++) {
  const opt = document.createElement("option");
  opt.value = String(m);
  opt.textContent = monthNames[m];
  $("monthJump").append(opt);
}
let fx = null;
let rangeUndo = null;
let preferredDay = null;
let importUndo = null,
  suppressed = 0;
setupViews();
if (history.view < 0)
  try {
    const savedDay = parseISO(localStorage.getItem("calendar-kz-diary-focus"));
    if (validDay(savedDay)) setFocus(savedDay);
  } catch {}
loadMonth();
applyTheme(history.theme, history.accent);
if (!locked && !localStorage.getItem(storageKey)) persistHistory();
else alarms();
setupPalette();
initPay();
setupV7();
setupGuide();
fx = initFx($, kzDate, () => renderPay());
$("fxQuick").onclick = () => {
  openEditor();
  $("fxGroup").open = true;
  $("fxGroup").scrollIntoView({ block: "start" });
};
render();

function showHours(a, b, plan) {
  const el = $("hoursRow");
  el.replaceChildren();
  const cells = [
    [year > 2027 && standardMode(prefs.mode) ? "План ≈" : "План", plan],
  ];
  const marks = Object.entries(pay.worked).filter(([day]) =>
    day.startsWith(monthKey() + "-"),
  );
  const sum = marks.reduce((n, [, v]) => n + v, 0);
  cells.push(["Факт по датам", marks.length ? sum : null]);
  cells.push([year>2027?"Норма ≈":"Норма", getPayNorm(month)]);
  for (const [label, n] of cells) {
    const col = document.createElement("div"),
      name = document.createElement("small"),
      value = document.createElement("strong");
    name.textContent = label;
    value.textContent = Number.isFinite(n) ? fmtNum.format(n) + " ч" : "—";
    col.append(name, value);
    el.append(col);
  }
}
function renderNext() {
  const today = kzDate();
  // Only this card forecasts weekdays. The confirmed ICS data is unchanged.
  const versions = personalVersions().map(v => ({...v, value:{...v.value, forecast:true}}));
  let result = nextWorkTimeline(today, versions, history.start);
  let label = "Ближайшая работа";
  if (result.status === "ok") {
    const next = scheduleAt(result.date.slice(0, 7));
    if (next?.mode === "shift") {
      label = "Ближайшая смена";
      // Skip an already started work block, never the first day of a new one.
      let t = parseISO(result.date);
      for (let i = 0; i < 366; i++, t += 86400000) {
        const day = iso(t),
          prev = iso(t - 86400000);
        const c = scheduleAt(day.slice(0, 7)),
          p = scheduleAt(prev.slice(0, 7));
        if (c?.mode !== "shift" || !validDay(t)) break;
        if (
          shiftStatus(t, c) === "work" &&
          classify(t, "shift", c).kind === "work" &&
          (p?.mode !== "shift" ||
            shiftStatus(t - 86400000, p) !== "work")
        ) {
          label = "Начало вахты";
          result = { date: day, status: "ok" };
          break;
        }
      }
    }
  }
  if (result.status === "ok" && !validDay(parseISO(result.date))) result = {status:"no-data"};
  if (result.status === "ok" && result.date >= "2028" && label === "Ближайшая работа")
    label = "По циклу ≈";
  const el = $("nextWork"),
    title = document.createElement("small"),
    value = document.createElement("strong");
  title.textContent = label;
  el.disabled = result.status !== "ok";
  value.textContent = el.disabled
    ? "Нет данных"
    : result.date === today
      ? "Сегодня"
      : new Intl.DateTimeFormat("ru-RU", {
          timeZone: "UTC",
          day: "numeric",
          month: "short",
          year: "numeric",
        }).format(new Date(parseISO(result.date)));
  el.replaceChildren(title, value);
  el.onclick = () => {
    if (!el.disabled) {
      const t = parseISO(result.date);
      year = new Date(t).getUTCFullYear();
      month = new Date(t).getUTCMonth();
      setFocus(t);
      loadMonth();
      render();
      $("grid").scrollIntoView({ block: "nearest" });
    }
  };
}

$("exportICS").addEventListener("click", () => {
  try {
    const a = parseISO($("start").value),
      b = parseISO($("end").value);
    if (a === null || b === null) throw Error("Укажи правильные даты.");
    const r = buildICSHistory(a, b, personalVersions(), history.start);
    if (r.count === 0) {
      $("icsNote").textContent =
        "Нет подтверждённых рабочих дней для экспорта" +
        (r.unknown ? "; спорных дней: " + r.unknown : "") +
        ".";
      return;
    }
    const name = "calendar-kz-" + iso(a) + "-" + iso(b) + ".ics";
    if (!window.NativeCalendar) throw Error("Нативный экспорт недоступен.");
    $("icsNote").textContent =
      "Выбери, куда сохранить " +
      r.count +
      " событий" +
      (r.unknown ? "; дат без подтверждения: " + r.unknown : "") +
      ". ";
    window.NativeCalendar.exportICS(name, r.text);
  } catch (e) {
    $("icsNote").textContent = e.message;
  }
});
renderNext();
setInterval(renderNext, 60000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) renderNext();
});

function editor(t) {
  const key = iso(t),
    d = history.days[key],
    r = d?.reminder;
  $("category").value = d?.status || "auto";
  $("memo").value = d?.note || "";
  $("planned").value = d?.plan ?? "";
  $("actual").value = history.worked[key] ?? "";
  $("labour").value=d?.labour??"";
  $("dayBasis").value=d?.dayBasis??"";
  $("planned").placeholder = hasSchedule() ? attendance(t, prefs.mode, {...prefs,days:null}) ?? "—" : "—";
  $("dayPause").value=d?.pause??"";
  $("dayPause").placeholder=String(prefs.mode==="shift"?prefs.pause??0:0);
  previewDay();
  $("dayHint").textContent = hasSchedule()
    ? "Факт уже без перерыва. Оставьте пустым для плана или укажите 0 для невыхода."
    : "До начала истории доступны отметки без расчёта зарплаты.";
  $("localHoliday").hidden = SUPPORTED_YEARS.includes(year);
  $("personalHoliday").checked = !!history.holidayManual[key];
  $("when").value = r?.when || "";
  $("zone").value = r?.zone || "device";
  $("message").value = r?.label || "";
  $("reminder").open = false;
  $("alarmInfo").textContent = $("alarmState").textContent;
  $("badDay").textContent = "";
  $("quick").replaceChildren();
  for (const n of new Set([
    0,
    8,
    11,
    prefs.mode === "shift" ? prefs.hours : 12,
  ])) {
    const q = document.createElement("button");
    q.textContent = n === 0 ? "Не вышел" : n + " ч";
    q.onclick = () => {
      $("actual").value = n;
      previewDay();
    };
    $("quick").append(q);
  }
}
function previewDay(){
  const el=$("dayPaid");
  if(selected==null||!hasSchedule()){el.textContent="";return}
  try{
    const key=iso(selected);
    const edit={status:$("category").value,plan:$("planned").value===""?null:$("planned").valueAsNumber};
    if($("dayPause").value!=="")edit.pause=$("dayPause").valueAsNumber;
    const c={...prefs,days:{[key]:edit}};
    const plan=scheduledDailyHours(selected,c.mode,c);
    el.textContent="К оплате · "+($("actual").value!==""?$("actual").value:plan==null?"—":fmtNum.format(plan))+" ч";
  }catch(e){el.textContent=e.message}
}
function saveDay(reset) {
  const key = iso(selected),
    prior = history.days[key],
    next = clone(history),
    status = $("category").value;
  const read = (id) => ($(id).value === "" ? null : Number($(id).value));
  const plan = read("planned"),
    fact = read("actual"),labour=read("labour"),dayBasis=$("dayBasis").value,
    when = $("when").value;
  const absent = ["off", "vacation", "travel", "sick"].includes(status);
  if (reset) {
    if (
      !confirm("Сбросить часы, отметки, заметку и напоминание за " + key + "?")
    )
      return;
    for (const map of ["days", "worked", "travelManual", "holidayManual"])
      delete next[map][key];
  } else {
    if (!["planned", "actual", "labour", "when","dayPause"].every((id) => $(id).reportValidity()))
      return;
    if (!when && $("message").value)
      return ($("badDay").textContent = "Укажите время напоминания.");
    if (
      when &&
      (when !== prior?.reminder?.when ||
        $("zone").value !== prior?.reminder?.zone) &&
      Date.parse(when + ($("zone").value === "device" ? "" : "+05:00")) <=
        Date.now()
    )
      return ($("badDay").textContent = "Выберите будущее время.");
    if (absent && plan > 0)
      return ($("badDay").textContent =
        "Для отсутствия оставьте нулевой план.");
    if (
      status === "auto" &&
      prefs.mode === "shift" &&
      travelStatus(selected, prefs) !== "none" &&
      (fact > 0 || plan > 0)
    )
      return ($("badDay").textContent =
        "Для работы в дороге выберите отметку «Работа».");
    const note = $("memo").value;
    const reminder = when
      ? {
          when,
          label: $("message").value.trim() || "Календарь · " + key,
          zone: $("zone").value,
        }
      : null;
    const pause=absent?null:read("dayPause");
    if (status === "auto" && plan === null && !note && !reminder && pause===null && labour===null && !dayBasis)
      delete next.days[key];
    else next.days[key] = { status, plan, note, reminder, ...(labour===null?{}:{labour}),...(dayBasis?{dayBasis}:{}), ...(pause===null?{}:{pause}) };
    if(hasSchedule()){
      try{
        const c={...prefs,days:next.days};
        if(pause>0&&!attendance(selected,c.mode,c))throw Error("Укажите длительность смены.");
        scheduledDailyHours(selected,c.mode,c);
      }catch(e){$("badDay").textContent=e.message;return}
    }
    if (fact === null) delete next.worked[key];
    else next.worked[key] = fact;
    if (!$("localHoliday").hidden) {
      if ($("personalHoliday").checked) next.holidayManual[key] = true;
      else delete next.holidayManual[key];
    }
  }
  history = next;
  if (!persistHistory())
    return ($("badDay").textContent = $("warning").textContent);
  clearRangeUndo();
  $("daySheet").close();
  loadMonth();
  render();
}
function overview() {
  const n = history.view,
    root = $("overview");
  root.replaceChildren();
  $("scale").value = n;
  document.querySelector(".calendar").classList.toggle("multi", n !== 1);
  drawDiary(n);
  if (n <= 1) return;
  const index = (year - 1991) * 12 + month;
  const start = Math.min(Math.floor(index / n) * n, 1320 - n);
  const first = new Date(Date.UTC(1991, start, 1)),
    last = new Date(Date.UTC(1991, start + n - 1, 1));
  if (last.getUTCFullYear() > 2027 && first.getUTCFullYear() <= 2027)
    $("estimate").textContent = "С 2028 года — прогноз. Даты Курбан-айта и дополнительные переносы уточняются.";
  const same = first.getUTCFullYear() === last.getUTCFullYear();
  const tag = (d) => monthNames[d.getUTCMonth()].slice(0, 3);
  $("monthLabel").textContent =
    n === 12
      ? String(year)
      : tag(first) +
        (same ? "" : " " + first.getUTCFullYear()) +
        " – " +
        tag(last) +
        " " +
        last.getUTCFullYear();
  $("prev").disabled = index < n;
  $("next").disabled = index + n >= 1320;
  for (let j = start; j < start + n; j++) {
    const d = new Date(Date.UTC(1991, j, 1)),
      y = d.getUTCFullYear(),
      m = d.getUTCMonth();
    const key = iso(+d).slice(0, 7),
      c = scheduleAt(key) || { ...defaultPrefs, days: history.days };
    const button = document.createElement("button"),
      box = document.createElement("span");
    button.textContent = monthNames[m] + (same ? "" : " " + y);
    button.setAttribute("aria-label", "Открыть " + monthNames[m] + " " + y);
    box.className = "mini";
    for (const i of monthGrid(y, m, c.mode, c)) {
      const cell = document.createElement("i");
      box.append(cell);
      if (!i) continue;
      cell.textContent = i.day;
      cell.className = i.kind;
      cell.dataset.t = i.t;
      if (selected === i.t) cell.classList.add("focusDate");
      mark(cell, i, c.mode, iso(i.t), history);
    }
    button.append(box);
    button.onclick = () => {
      jump(y, m, false);
      scaleTo(1);
      document.querySelector(".period").scrollIntoView({ block: "nearest" });
    };
    root.append(button);
  }
}
function scaleTo(n, alreadyTicked = false) {
  if (history.view !== n) {
    if (!alreadyTicked) detent(n);
    if (selected === null) setFocus(focusDay());
    history.view = n;
    persistHistory();
  }
  loadMonth();
  render();
}
function norms() {
  const y = +$("normYear").value,
    mode = $("normMode").value,
    totals = [0, 0, 0];
  $("normRows").replaceChildren();
  $("publicDays").replaceChildren();
  for (let m = 0; m < 12; m++) {
    const a = balance(m, mode, 40, y),
      b = balance(m, mode, 36, y);
    if (!a || !b) continue;
    const row = $("normRows").insertRow(),
      btn = document.createElement("button");
    btn.textContent = monthNames[m];
    btn.onclick = () => {
      const box = $("publicDays");
      box.replaceChildren();
      const title = document.createElement("h3");
      title.textContent =
        monthNames[m] + " · " + y + " · " + (mode === "six" ? "6/1" : "5/2");
      box.append(title);
      if (y>=2028||SUPPORTED_YEARS.includes(y)) {
        const grid = document.createElement("div");
        grid.className = "officialGrid";
        for (const label of ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"]) {
          const el = document.createElement("strong");
          el.textContent = label;
          grid.append(el);
        }
        box.append(grid);
        for (const i of monthGrid(y, m, mode, {forecast:true})) {
          const el = document.createElement("span");
          grid.append(el);
          if (!i) continue;
          el.className = i.kind;
          el.textContent = i.day;
          el.title = i.event || i.label;
          officialTile(el,i.kind);
          if (
            ["holiday", "transfer"].includes(i.kind) ||
            i.label.includes("перенос")
          ) {
            const line = document.createElement("p");
            line.textContent = i.day + " · " + (i.event || i.label);
            box.append(line);
          }
        }
      } else box.append("Доступен пример баланса без официальных дат.");
      const go = document.createElement("button");
      go.textContent = "Перейти в мой график";
      go.onclick = () => {
        jump(y, m, false);
        $("personal").click();
        scaleTo(1);
        window.scrollTo(0, 0);
      };
      box.append(go);
      box.scrollIntoView({ block: "start" });
    };
    row.insertCell().append(btn);
    [a.days, a.hours, b.hours].forEach((v, i) => {
      totals[i] += v;
      row.insertCell().textContent = fmtNum.format(v);
    });
  }
  $("normSummary").textContent = totals[0]
    ? totals[0] +
      " дн. · " +
      fmtNum.format(totals[1]) +
      " / " +
      fmtNum.format(totals[2]) +
      " ч"
    : "Норм нет";
  $("normSummary").classList.toggle("warning",y>=2028);
  $("normWarning").textContent= y>=2028 ? provisional(y)+(edition.error?" Обновление не применено.":"") : "";
  if(y>=2028){
    $("normSummary").textContent="Прогноз · "+$("normSummary").textContent;
    $("normFoot").textContent= "Ст. 5 Закона о праздниках, ст. 84 ТК. Редакция "+edition.current.revision+".";
    return;
  }
  $("normFoot").textContent =
    (YEAR_BALANCES[y]?.method === "rules"
      ? "Расчёт по правилам. "
      : "Баланс рабочего времени. ") +
    (y === 2027
      ? "Минтруд, 25.12.2026. При 5/2 рабочие субботы 3 июля и 11 декабря. Выходные 5 июля и 17 декабря. Отдельный подписанный акт переноса не установлен. "
      : "") +
    "Личные изменения отдельно. Выберите месяц для просмотра дат.";
}
function setupViews() {
  for (const [value, name] of Object.entries(categories))
    $("category").add(new Option(name, value));
  for(const id of ["dayPause","actual","planned"])$(id).oninput=previewDay;
  $("category").onchange = () => {
    const s = $("category").value;
    $("planned").value = ["off", "sick", "travel", "vacation"].includes(s)
      ? 0
      : s === "training"
        ? 8
        : "";
    if(["off","sick","travel","vacation"].includes(s)){
      $("actual").value=0;
      $("dayPause").value="";
    }
    previewDay();
  };
  $("saveDay").onclick = () => saveDay(false);
  $("revertDay").onclick = () => saveDay(true);
  $("exitDay").onclick = () => $("daySheet").close();
  $("clearAlarm").onclick = () => {
    $("when").value = "";
    $("message").value = "";
  };
  $("onThisDate").onclick = () => {
    $("when").value = iso(selected) + "T09:00";
    $("when").focus();
  };
  $("enableAlerts").onclick = () => window.NativeCalendar?.allowAlerts?.();
  window.addEventListener("refreshalerts", alarms);
  {
    const link = document.createElement("a");
    link.href = "https://github.com/doctorcto99-sketch/production-calendar-kz";
    link.textContent = "Исходный код на GitHub";
    $("repoInfo").replaceChildren(link);
    const issues = document.createElement("a");
    issues.href = link.href + "/issues";
    issues.id = "issueLink";
    issues.textContent = "Открыть обсуждения GitHub Issues";
    issues.rel = link.rel = "noreferrer noopener";
    $("feedback").append(issues,element("p","Текст не отправляется. Публикуйте только сведения, которые можно показать всем.","fine"));

  }
  $("rawCopy").hidden = !locked;
  if (locked) {
    $("backupExport").disabled = true;
    $("saveDay").disabled = true;
    $("revertDay").disabled = true;
    $("doneSettings").disabled = true;
  }
  $("rawCopy").onclick = () => {
    const raw =
      localStorage.getItem(storageKey) ??
      localStorage.getItem("calendar-kz-history-v1");
    if (!window.NativeCalendar?.exportBackup) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(
        new Blob([raw], { type: "application/json" }),
      );
      a.download = "recovery.json";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      return;
    }
    window.NativeCalendar?.exportBackup?.(
      "calendar-kz-backup-" + kzDate() + ".json",
      raw,
    );
  };
  $("rollback").onclick = () => {
    if (
      importUndo &&
      confirm("Вернуть данные до импорта? Более поздние правки будут сброшены.")
    ) {
      history = importUndo;
      if (persistHistory()) {
        undoState = null;
        $("undoHistory").disabled = true;
        clearRangeUndo();
        importUndo = null;
        $("rollback").hidden = true;
        cancelEditor();
      }
    }
  };
  for (const y of [...Object.keys(YEAR_BALANCES).map(Number).sort((a,b)=>a-b),...Array.from({length:73},(_,i)=>2028+i)])
    $("normYear").add(new Option(y>=2028?y+" ≈":y, y));
  $("normMode").onchange = $("normYear").onchange = norms;
  for (const id of ["personal", "official"])
    $(id).onclick = () => {
      const active = id === "official";
      document.querySelector(".shell").classList.toggle("production", active);
      $("annualTab").hidden = !active;
      $("official").setAttribute("aria-pressed", String(active));
      $("personal").setAttribute("aria-pressed", String(!active));
      if (active) {
        $("normYear").value = (year>=2028||YEAR_BALANCES[year]) ? year : 2027;
        $("normMode").value = prefs.mode === "six" ? "six" : "std";
        norms();
      }
    };
  for (const n of levels()) $("scale").add(new Option(levelName(n), n));
  $("scale").onchange = () => {
    panel(false);
    scaleTo(+$("scale").value);
  };
  $("periodToggle").onclick = () => panel($("navPanel").hidden);
  $("settingsDialog").addEventListener("close", () => {
    $("reviewText").value = "";
    $("reviewStatus").textContent = "Ничего не отправляется.";
  });
  $("copyReview").onclick = async () => {
    const area = $("reviewText"),
      value = area.value.trim();
    if (!value)
      return ($("reviewStatus").textContent = "Введите текст отзыва.");
    try {
      await navigator.clipboard.writeText(value);
      $("reviewStatus").textContent =
        "Скопировано. Отправьте текст сами, если хотите.";
    } catch {
      area.focus();
      area.select();
      $("reviewStatus").textContent = "Текст выделен. Выберите «Копировать».";
    }
  };
  setupRange();
  gestures();
}
function levels() {
  return [-1, -7, ...Array.from({ length: 12 }, (_, i) => i + 1)];
}
function validDay(t) {
  return (
    Number.isFinite(t) &&
    t >= Date.UTC(1991, 0, 1) &&
    t <= Date.UTC(2100, 11, 31)
  );
}
function focusDay() {
  const today = parseISO(kzDate());
  return validDay(selected) && iso(selected).startsWith(monthKey())
    ? selected
    : iso(today).startsWith(monthKey())
      ? today
      : Date.UTC(year, month, 1);
}
function setFocus(t, keep = false) {
  if (!validDay(t)) return;
  const d = new Date(t);
  year = d.getUTCFullYear();
  month = d.getUTCMonth();
  selected = t;
  if (!keep) preferredDay = d.getUTCDate();
}
function moveFocus(t) {
  if (!validDay(t)) return;
  setFocus(t);
  loadMonth();
  render();
}
function jump(y, m, paint = true) {
  if (y < 1991 || y > 2100) return;
  preferredDay ??= new Date(focusDay()).getUTCDate();
  setFocus(
    Date.UTC(
      y,
      m,
      Math.min(preferredDay, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()),
    ),
    true,
  );
  if (paint) {
    loadMonth();
    render();
  }
}
function panel(open) {
  $("periodToggle").setAttribute("aria-expanded", String(open));
  $("navPanel").hidden = !open;
}
function openDay(t) {
  if (!validDay(t)) return;
  const changed = !iso(t).startsWith(monthKey());
  setFocus(t);
  if (changed || history.view < 0) {
    loadMonth();
    render();
  }
  dateDetail(t);
  for (const id of ["editBlock", "noteBlock", "reminder"]) $(id).open = false;
  prepareRange();
  $("daySheet").showModal();
  $("daySheet").scrollTop = 0;
}
function element(tag, text, cls) {
  const e = document.createElement(tag);
  e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function shortDate(t) {
  return new Date(t).toLocaleDateString("ru-RU", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
  });
}
function monday(t) {
  return t - ((new Date(t).getUTCDay() + 6) % 7) * 86400000;
}
function dayInfo(t) {
  const key = iso(t),
    c = scheduleAt(key.slice(0, 7));
  const info = c ? classify(t, c.mode, c) : {kind:"unknown", noSchedule:true, label:"Нет графика"},
    plan = c ? scheduledDailyHours(t, c.mode, c) : null,
    actual = history.worked[key],
    d = history.days[key];
  const hours =
    (plan!=null && attendance(t,c.mode,c)>plan ? "План к оплате " : "План ") +
    (plan == null ? "—" : fmtNum.format(plan) + " ч") +
    "   ·   Факт " +
    (actual == null ? "—" : fmtNum.format(actual) + " ч")+(d?.labour!=null?" · отработано "+fmtNum.format(d.labour)+" ч":"");
  return { key, info, hours, d, mode:c?.mode };
}
function diaryCard(t, week) {
  const { key, info, hours, d, mode } = dayInfo(t);
  const card = element("button", "", "entry " + info.kind);
  card.dataset.t = t;
  if (t === selected) card.classList.add("focusDate");
  if (key === kzDate()) card.setAttribute("aria-current", "date");
  const dow = new Date(t)
    .toLocaleDateString("ru-RU", { weekday: "short", timeZone: "UTC" })
    .toUpperCase();
  const side = element("span", dow, "weekday");
  side.append(element("b", new Date(t).getUTCDate()));
  mark(side,info,mode,key,history);
  const body = element("span", "", "entryBody");
  body.append(
    element(
      "b",
      info.travel === "out"
        ? "На вахту"
        : info.travel === "back"
          ? "С вахты"
          : info.label,
    ),
    element("small", hours),
  );
  if (
    info.event &&
    (info.holiday ||
      info.kind === "holiday" ||
      info.kind === "transfer" ||
      info.label.includes("перенос"))
  )
    body.append(element("small", info.event));
  if (d?.note) body.append(element("span", d.note, "entryNote"));
  if (week)
    for (const [source, r] of timedItems(key))
      body.append(
        element("span", r.when.slice(11) + " · " + r.label, "entryNote"),
      );
  if (!week)
    body.append(
      element(
        "small",
        d || history.worked[key] != null
          ? "Изменить день ›"
          : "Добавить изменение ›",
        "editHint",
      ),
    );
  card.append(side, body);
  card.onclick = () => openDay(t);
  return card;
}
function timedItems(key) {
  return Object.entries(history.days)
    .filter(([, d]) => d.reminder?.when.startsWith(key + "T"))
    .map(([src, d]) => [src, d.reminder])
    .sort((a, b) => a[1].when.localeCompare(b[1].when));
}
function drawDiary(n) {
  const root = $("diary"),
    t = focusDay(),
    a = monday(t),
    b = a + 6 * 86400000;
  root.replaceChildren();
  root.hidden = n > 0;
  const menu = $("dayJump");
  menu.replaceChildren();
  for (let i = 1; i <= new Date(Date.UTC(year, month + 1, 0)).getUTCDate(); i++)
    menu.add(new Option(i, i));
  menu.value = new Date(t).getUTCDate();
  $("viewName").textContent = $("scale").selectedOptions[0].textContent;
  document.querySelector(".calendar").classList.toggle("diaryMode", n < 0);
  document.querySelector(".calendar").dataset.focus = iso(t);
  if (n > 0) return;
  if (!locked)
    try {
      localStorage.setItem("calendar-kz-diary-focus", iso(t));
    } catch {}
  $("prev").disabled = !validDay(t + n * 86400000);
  $("next").disabled = !validDay(t - n * 86400000);
  if (n === -7) {
    if (a < Date.UTC(2028,0,1) && b >= Date.UTC(2028,0,1))
      $("estimate").textContent = "С 2028 года — прогноз. Даты Курбан-айта и дополнительные переносы уточняются.";
    $("monthLabel").textContent =
      shortDate(a) +
      " – " +
      shortDate(b) +
      " · " +
      new Date(b).getUTCFullYear();
    for (let i = a; i <= b; i += 86400000)
      if (validDay(i)) root.append(diaryCard(i, true));
    return;
  }
  $("monthLabel").textContent = fmt.format(new Date(t));
  root.append(diaryCard(t, false));
  const times = timedItems(iso(t));
  for (let i = 0; i < 24; i++) {
    const hh = String(i).padStart(2, "0"),
      row = element("div", "", "slot");
    const hour = element("button", hh + ":00", "timeSlot");
    hour.setAttribute("aria-label", "Напомнить в " + hh + ":00");
    hour.onclick = () => {
      openDay(t);
      $("reminder").open = true;
      if (!$("when").value) $("when").value = iso(t) + "T" + hh + ":00";
      $("message").focus();
    };
    const entries = element("div", "");
    for (const [source, r] of times)
      if (r.when.slice(11, 13) === hh) {
        const event = element(
          "button",
          r.when.slice(11) +
            " · " +
            r.label +
            (r.zone === "device" ? "" : " · Алматы"),
          "eventSlot",
        );
        event.onclick = () => {
          openDay(parseISO(source));
          $("reminder").open = true;
        };
        entries.append(event);
      }
    row.append(hour, entries);
    root.append(row);
  }
}
function shiftPreview() {
  const target = $("cyclePreview");
  target.replaceChildren();
  if (prefs.mode !== "shift" || !validMonth($("effectiveMonth").value)) return;
  const base = parseISO(prefs.anchor.slice(0, 7) + "-01");
  const rest = prefs.phase === "off";
  const edge = parseISO(prefs.anchor) + (rest ? prefs.off : prefs.on) * 86400000;
  $("phasePreview").textContent =
    prefs.on + "/" + prefs.off + " · " + (rest ? "отдых" : "работа") +
    " с " + shortDate(parseISO(prefs.anchor)) +
    (validDay(edge) ? (rest ? " · работа с " : " · отдых с ") + shortDate(edge) : "") +
    ". Версия с " + $("effectiveMonth").value + ".";
  for (let j = 0; j < 2; j++) {
    const d = new Date(base);
    d.setUTCMonth(d.getUTCMonth() + j);
    if (!validDay(+d)) continue;
    const box = element(
        "div",
        monthNames[d.getUTCMonth()] + " " + d.getUTCFullYear(),
      ),
      grid = element("span", "", "mini");
    for (const i of monthGrid(
      d.getUTCFullYear(),
      d.getUTCMonth(),
      "shift",
      prefs,
    ))
      {
        const cell=element("i",i?.day ?? "",i?.kind || "");
        if(i) {
          cell.dataset.date = iso(i.t);
          if (cell.dataset.date === prefs.anchor) cell.classList.add("focusDate");
          mark(cell,i,"shift",iso(i.t),history);
        }
        grid.append(cell);
      }
    box.append(grid);
    target.append(box);
  }
}

function levelName(n) {
  return n === -1
    ? "День"
    : n === -7
      ? "Неделя"
      : n === 1
        ? "Месяц"
        : n === 12
          ? "Год"
          : n + (n < 5 ? " месяца" : " месяцев");
}
function hapticOn() {
  try {
    return localStorage.getItem("calendar-haptics") !== "false";
  } catch {
    return true;
  }
}
function detent(n) {
  window.dispatchEvent(new CustomEvent("calendarstep", { detail: n }));
  if (hapticOn() && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    window.NativeCalendar?.scaleTick?.();
}
function gestures() {
  const el = document.querySelector(".calendar"),
    sizes = levels(),
    dist = ([a, b]) => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  let mode = "",
    x = 0,
    y = 0,
    delta = 0,
    initial = 0,
    index = 0,
    focus = null;
  function cancel() {
    if (mode) suppressed = performance.now() + 350;
    mode = "";
    $("detent").hidden = true;
  }
  el.addEventListener(
    "touchstart",
    (e) => {
      const pts = e.touches;
      if (pts.length === 1) {
        mode = "";
        suppressed = 0;
        delta = 0;
        if (
          e.target.closest(
            "select,input,textarea,summary,#navPanel,.monthPay,.annual,#annualDetails,details",
          )
        )
          return;
        x = pts[0].clientX;
        y = pts[0].clientY;
        mode = "tap";
        return;
      }
      e.preventDefault();
      if (pts.length > 2 || mode === "cancel") {
        cancel();
        mode = "cancel";
        return;
      }
      if (pts.length === 2) {
        mode = "pinch";
        initial = dist(pts);
        index = sizes.indexOf(history.view);
        const middle = document.elementFromPoint(
          (pts[0].clientX + pts[1].clientX) / 2,
          (pts[0].clientY + pts[1].clientY) / 2,
        );
        const hit = Number(middle?.closest("[data-t]")?.dataset.t);
        focus = validDay(selected)
          ? selected
          : validDay(hit)
            ? hit
            : focusDay();
      }
    },
    { passive: false },
  );
  el.addEventListener(
    "touchmove",
    (e) => {
      const pts = e.touches;
      if (mode === "pinch" && pts.length === 2) {
        e.preventDefault();
        const amount = initial - dist(pts),
          base = sizes.indexOf(history.view);
        // A 36 px dead band between neighboring detents prevents oscillation.
        while (true) {
          const offset = amount - (index - base) * 80;
          const direction = offset >= 58 ? 1 : offset <= -58 ? -1 : 0;
          if (!direction || sizes[index + direction] === undefined) break;
          index += direction;
          detent(sizes[index]);
          $("detent").textContent = levelName(sizes[index]);
          $("detent").hidden = false;
        }
        return;
      }
      if (pts.length !== 1 || !["tap", "swipe"].includes(mode)) return;
      const dx = pts[0].clientX - x,
        dy = pts[0].clientY - y;
      if (mode === "tap") {
        if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
        if (Math.abs(dx) < 1.5 * Math.abs(dy)) {
          mode = "scroll";
          return;
        }
        mode = "swipe";
      }
      e.preventDefault();
      delta = dx;
    },
    { passive: false },
  );
  window.addEventListener(
    "touchend",
    (e) => {
      if (!mode || e.touches.length) return;
      const kind = mode;
      if (kind === "tap") {
        mode = "";
        return;
      }
      cancel();
      if (kind === "pinch" && sizes[index] !== history.view) {
        if (focus !== selected) setFocus(focus);
        scaleTo(sizes[index], true);
        const anchor = el.querySelector(
          "#overview .focusDate, #diary .focusDate, #grid .selected",
        );
        if (anchor && anchor.offsetHeight)
          anchor.scrollIntoView({ block: "nearest" });
      } else if (
        kind === "swipe" &&
        Math.abs(delta) >= Math.max(48, Math.min(86, el.clientWidth * 0.15))
      )
        step(delta < 0 ? 1 : -1);
    },
    true,
  );
  for (const type of ["touchcancel", "blur", "pagehide", "orientationchange"])
    window.addEventListener(type, cancel, true);
  window.addEventListener("resize", () => {
    if (mode) cancel();
  });
  el.addEventListener(
    "click",
    (e) => {
      if (
        mode === "pinch" ||
        mode === "swipe" ||
        mode === "cancel" ||
        (e.detail && performance.now() < suppressed)
      ) {
        e.preventDefault();
        e.stopImmediatePropagation();
      }
    },
    true,
  );
  el.addEventListener("keydown", (e) => {
    if (e.target.closest("input,textarea,select,details")) return;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      step(e.key === "ArrowLeft" ? -1 : 1);
    }
  });
}

function clearRangeUndo() {
  rangeUndo = null;
  $("undoRange").hidden = true;
}
function prepareRange() {
  $("rangeBlock").open = false;
  $("rangeEnd").min = iso(selected);
  $("rangeEnd").value = iso(selected);
  $("rangeType").value = "";
  $("rangeHours").value = "";
  $("editBlock").open = $("reminder").open = $("noteBlock").open = false;
  showRangePreview();
}
function showRangePreview() {
  const end = parseISO($("rangeEnd").value),
    type = $("rangeType").value,
    hours = $("rangeHours");
  const absent = ["off", "vacation", "sick", "travel"].includes(type);
  if (absent) hours.value = 0;
  hours.disabled = absent;
  const ok = validDay(end) && end >= selected && type && hours.validity.valid;
  $("applyRange").disabled = !ok || locked;
  if (!ok) {
    $("rangePreview").textContent = "Выберите отметку и конечную дату.";
    return;
  }
  const previous = Object.keys(history.days).filter(
    (k) => k >= iso(selected) && k <= iso(end),
  ).length;
  const preview =
    iso(selected) +
    " — " +
    iso(end) +
    " · " +
    ((end - selected) / 86400000 + 1) +
    " дн. · " +
    categories[type] +
    " · " +
    (hours.value === "" ? "по графику" : hours.value + " ч/день") +
    ". Дней с записями · " +
    previous +
    ". Меняются только отметка и план. Факт, заметки, напоминания и цикл сохраняются.";
  $("rangePreview").textContent = preview;
  return {
    end,
    type,
    plan: hours.value === "" ? null : Number(hours.value),
    preview,
  };
}
function setupRange() {
  $("rangeType").add(new Option("Выбрать", ""));
  for (const [k, v] of Object.entries(categories))
    if (k !== "auto") $("rangeType").add(new Option(v, k));
  $("rangeBlock").ontoggle = () => {
    const multi = $("rangeBlock").open;
    for (const id of [
      "editBlock",
      "noteBlock",
      "reminder",
      "saveDay",
      "revertDay",
    ])
      $(id).hidden = multi;
    if (multi) showRangePreview();
  };
  $("rangeEnd").oninput = $("rangeHours").oninput = showRangePreview;
  $("rangeType").onchange = () => {
    $("rangeHours").value = "";
    showRangePreview();
  };
  $("cancelRange").onclick = () => {
    $("rangeBlock").open = false;
  };
  $("applyRange").onclick = () => {
    const data = showRangePreview();
    if (
      !data ||
      !confirm(
        data.preview +
          " Несохранённые поля отдельного дня не применятся. Продолжить?",
      )
    )
      return;
    const next = clone(history),
      prior = {};
    for (let t = selected; t <= data.end; t += 86400000) {
      const key = iso(t),
        d = history.days[key];
      prior[key] = d ?? null;
      next.days[key] = {
        ...(d?.pause!=null&&!["off","sick","travel","vacation"].includes(data.type)?{pause:d.pause}:{}),
        ...(d?.labour!=null?{labour:d.labour}:{}),...(d?.dayBasis?{dayBasis:d.dayBasis}:{}),
        status: data.type,
        plan: data.plan,
        note: d?.note ?? "",
        reminder: d?.reminder ?? null,
      };
    }
    history = next;
    if (!persistHistory()) {
      $("badDay").textContent = $("warning").textContent;
      return;
    }
    rangeUndo = prior;
    $("undoRange").hidden = false;
    $("daySheet").close();
    loadMonth();
    render();
  };
  $("undoRange").onclick = () => {
    if (!rangeUndo) return;
    const next = clone(history);
    for (const [key, value] of Object.entries(rangeUndo))
      if (value === null) delete next.days[key];
      else next.days[key] = value;
    history = next;
    if (persistHistory()) {
      clearRangeUndo();
      loadMonth();
      render();
    }
  };
}

// An inline hint, never a modal. Only the guide preference is persisted.
function closeGuide(reason = "skipped") {
  const guide = $("guide"), group = $("guideGroup");
  if (guide.hidden) return false;
  const replay = group.contains(guide);
  const inside = guide.contains(document.activeElement);
  guide.hidden = true;
  if (replay) group.open = false;
  try { localStorage.setItem("calendar-kz-guide", reason); } catch {}
  if (inside) (replay ? group.querySelector("summary") : $("periodToggle")).focus({preventScroll:true});
  return true;
}
function setupGuide(){
  const cards = [
    ["Календарь", "Листайте влево или вправо. Сведите пальцы для обзора. Дату и масштаб можно выбрать по заголовку."],
    ["Мой график", "В настройках откройте «График». Для вахты выберите цикл, дату и первый день работы или отдыха."],
    ["Один день", "Нажмите дату → «Редактировать день». Укажите план и факт. Здесь же можно добавить заметку или напоминание."],
    ["Оплата и копия", "Сравните план, факт и норму под месяцем. В настройках доступны ставка, валюта и резервная копия."]
  ];
  const guide = $("guide"), group = $("guideGroup");
  let step = 0;
  function show(n){
    step = n;
    $("guideTitle").textContent = (step+1)+" из "+cards.length+" · "+cards[step][0];
    $("guideText").textContent = cards[step][1];
    $("prevGuide").hidden = step===0;
    $("nextGuide").textContent = step===cards.length-1 ? "Готово" : "Далее";
    guide.hidden = false;
  }
  $("skipGuide").onclick = () => closeGuide();
  $("prevGuide").onclick = () => { if (step) show(step-1); if (!step) $("nextGuide").focus(); };
  $("nextGuide").onclick = () => step===cards.length-1 ? closeGuide("done") : show(step+1);
  group.ontoggle = () => {
    if (group.open) {
      group.append(guide);
      show(0);
      group.scrollIntoView({block:"nearest"});
    } else if (group.contains(guide)) closeGuide();
  };
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape" && !e.repeat && closeGuide()){
      e.preventDefault();e.stopPropagation();
    }
  },true);
  window.closeCalendarGuide = () => closeGuide();
  // Leave the day target in place until its click has actually completed.
  document.addEventListener("click",e=>{
    if (!guide.hidden && !group.contains(guide) && !guide.contains(e.target) &&
        e.target.closest("button,a,summary,select,input")) closeGuide();
  });
  if(firstVisit && !locked)show(0);
}
