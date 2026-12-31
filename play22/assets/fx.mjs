// Display only. No reference to payroll, history, backup or account data.
export function validDate(s) {
  if (
    typeof s !== "string" ||
    !/^\d{4}-\d\d-\d\d$/.test(s) ||
    s < "1991-01-01" ||
    s > "2100-12-31"
  )
    return false;
  const t = Date.parse(s + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === s;
}
function ratio(x) {
  const s = String(x),
    m = /^(\d{1,18})(?:\.(\d{1,12}))?$/.exec(s);
  if (!m) throw Error("Неверное число");
  return [BigInt(m[1] + (m[2] || "")), 10n ** BigInt(m[2]?.length || 0)];
}
export function validQuote(r) {
  return (
    Array.isArray(r) &&
    r.length === 2 &&
    typeof r[0] === "string" &&
    /^\d{1,9}(\.\d{1,8})?$/.test(r[0]) &&
    ratio(r[0])[0] > 0n &&
    typeof r[1] === "string" &&
    /^10{0,4}$/.test(r[1])
  );
}
export function validateTable(t, today, requested = "") {
  if (
    !t ||
    !validDate(t.date) ||
    t.date > today ||
    (requested && requested !== t.date) ||
    !t.quotes ||
    Array.isArray(t.quotes)
  )
    return false;
  const keys = Object.keys(t.quotes);
  return (
    keys.length > 0 &&
    keys.length <= 250 &&
    keys.every(
      (k) => /^[A-Z]{3}$/.test(k) && k !== "KZT" && validQuote(t.quotes[k]),
    )
  );
}
export function convert(amount, src, dst, quotes, count = 1) {
  const quote = (k) => {
    const r = k === "KZT" ? ["1", "1"] : quotes[k];
    if (!validQuote(r)) throw Error("Нет курса");
    const [a, b] = ratio(r[0]);
    return [a, b * BigInt(r[1])];
  };
  const [sn, sd] = quote(src),
    [dn, dd] = quote(dst),
    [n, d] = ratio(Math.abs(amount));
  const [units, scale] = ratio(count);
  if (!units) throw Error("Пустой период");
  const top = n * sn * dd * 100n * scale,
    bot = d * sd * dn * units;
  const cents = (top * 2n + bot) / (bot * 2n);
  return (
    (amount < 0 && cents ? "-" : "") +
    cents / 100n +
    "." +
    String(cents % 100n).padStart(2, "0")
  );
}
const currencies =
  "KZT USD EUR RUB CNY VND GBP AUD AZN AMD BYN BRL HUF HKD GEL DKK AED EGP ILS INR IDR IRR CAD QAR KWD KGS MYR MXN MDL MNT NOK OMR PKR PLN SAR RON XDR SGD TJS THB TRY UZS UAH CZK SEK CHF ZAR KRW JPY".split(
    " ",
  );
export function initFx($, today, refresh) {
  const key = "calendar-fx-display-v1";
  let state = { currency: "KZT", requested: "", tables: {} },
    waiting = null,
    timer,
    failure = "",
    fresh = "";
  try {
    const x = JSON.parse(localStorage.getItem(key));
    if (
      x &&
      currencies.includes(x.currency) &&
      (!x.requested || (validDate(x.requested) && x.requested <= today())) &&
      x.tables &&
      typeof x.tables === "object" &&
      !Array.isArray(x.tables)
    ) {
      state = { currency: x.currency, requested: x.requested, tables: {} };
      for (const [k, v] of Object.entries(x.tables))
        if (
          (k === "latest" || validDate(k)) &&
          validateTable(v, today(), k === "latest" ? "" : k) &&
          Number.isFinite(v.saved)
        )
          state.tables[k] = v;
      if (
        x.manual &&
        currencies.includes(x.manual.code) &&
        validQuote(x.manual.quote) &&
        validDate(x.manual.date) &&
        x.manual.date <= today()
      )
        state.manual = x.manual;
    }
  } catch {}
  function store(next) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      state = next;
      return true;
    } catch {
      failure = "Настройки курса не сохранены.";
      return false;
    }
  }
  function selected() {
    const code = state.currency,
      k = state.requested || "latest",
      m = state.manual;
    if (code === "KZT")
      return { info: "Ставки и расчёт договора в тенге.", quotes: {} };
    if (m && m.code === code)
      return { info: "Вручную · " + m.date, quotes: { [code]: m.quote } };
    const t = state.tables[k];
    if (!t?.quotes?.[code] || t.date > today())
      return { info: "Нет курса " + code + " · суммы в ₸", quotes: {} };
    return {
      info:
        "НБК · " +
        t.date +
        (state.requested
          ? " · на дату"
          : t.date < today()
            ? " · устарел"
            : " · за сегодня") +
        (fresh === k ? "" : " · кэш"),
      quotes: t.quotes,
      saved: t.saved,
    };
  }
  function update() {
    const { info, quotes, saved } = selected(),
      code = state.currency,
      q = quotes[code];
    $("currency").value = $("fxCurrency").value = code;
    $("fxMode").value =
      state.manual?.code === code
        ? "manual"
        : state.requested
          ? "past"
          : "latest";
    $("fxDate").value = state.requested || state.manual?.date || today();
    $("fxDate").max = today();
    $("fxManual").value =
      state.manual?.code === code ? state.manual.quote[0] : "";
    $("fxStatus").textContent = [
      info,
      q ? q[1] + " " + code + " = " + q[0] + " ₸" : "",
      saved ? "Получено " + new Date(saved).toLocaleString("ru-RU") : "",
      failure,
    ]
      .filter(Boolean)
      .join(" · ");
    $("fxQuick").hidden = code === "KZT";
    $("fxQuick").textContent = info + " ›";
    $("fxRefresh").disabled = waiting !== null;
    $("fxRefresh").textContent =
      waiting !== null ? "Запрос…" : "Получить курс НБК";
    showMode();
    refresh();
  }
  function showMode() {
    $("fxDateLabel").hidden = $("fxMode").value === "latest";
    $("fxManualLabel").hidden = $("fxMode").value !== "manual";
    $("fxRefresh").hidden = $("fxMode").value === "manual";
  }
  function load() {
    if (waiting !== null) return;
    if (!window.NativeCalendar?.loadRates) {
      failure = "Загрузка доступна в Android. Можно задать курс вручную.";
      update();
      return;
    }
    waiting = state.requested || "latest";
    failure = "";
    try {
      if (!window.NativeCalendar.loadRates(state.requested)) throw Error();
      timer = setTimeout(() => window.receiveRates(null), 27000);
      update();
    } catch {
      window.receiveRates(null);
    }
  }
  window.receiveRates = (t) => {
    if (waiting === null) return;
    const k = waiting;
    waiting = null;
    clearTimeout(timer);
    if (
      !validateTable(t, today(), k === "latest" ? "" : k) ||
      (k === "latest" && state.tables.latest?.date > t.date)
    )
      failure = "Курс не получен. Кэш сохранён.";
    else {
      const tables = {
        ...state.tables,
        [k]: { date: t.date, quotes: t.quotes, saved: Date.now() },
      };
      const keys = Object.keys(tables)
        .filter((x) => x !== "latest")
        .sort((a, b) => tables[b].saved - tables[a].saved);
      for (const old of keys.slice(12)) delete tables[old];
      if (store({ ...state, tables })) fresh = k;
    }
    update();
  };
  for (const id of ["currency", "fxCurrency"])
    for (const c of currencies) $(id).add(new Option(c, c));
  $("currency").onchange = () => {
    failure = "";
    store({ ...state, currency: $("currency").value });
    update();
  };
  $("fxMode").onchange = showMode;
  function apply(fetch) {
    const code = $("fxCurrency").value,
      mode = $("fxMode").value,
      date = $("fxDate").value;
    failure = "";
    if (mode !== "latest" && (!validDate(date) || date > today()))
      return ($("fxStatus").textContent =
        "Выберите прошедшую дату или сегодня.");
    const next = {
      ...state,
      currency: code,
      requested: mode === "past" ? date : "",
      manual: null,
    };
    if (mode === "manual") {
      const q = [$("fxManual").value.trim().replace(",", "."), "1"];
      if (code === "KZT" || !validQuote(q))
        return ($("fxStatus").textContent =
          "Укажите стоимость одной единицы иностранной валюты в ₸.");
      next.manual = { code, quote: q, date };
    }
    if (store(next) && fetch && mode !== "manual") load();
    else update();
  }
  $("fxApply").onclick = () => apply(false);
  $("fxRefresh").onclick = () => apply(true);
  update();
  return (n, count = 1) => {
    const code = state.currency,
      { quotes } = selected();
    if (code === "KZT" || !quotes[code]) return null;
    const [a, b] = convert(n, "KZT", code, quotes, count).split(".");
    return a.replace(/\B(?=(\d{3})+(?!\d))/g, " ") + "," + b + " " + code;
  };
}
