import {projection} from "./forecast.mjs";
// Pure deterministic calendar functions. 2027 dates per Ministry publication of 2026-12-25.
export const SOURCE =
  "https://www.gov.kz/org/enbek/documents/details/1119065?lang=ru";
export const LAW = "https://old.adilet.zan.kz/rus/docs/Z010000267_";
export const VERSION = "25.12.2026";
export const XLS_SHA =
  "edcde164410965dd4a2bcfb8effb51e876abce2054175c23a3502ccc7f54d60d";
export const OFFICIAL_XLS = Object.freeze(
  [
    [31.0, 29.0, 18.0, 144.0, 23.0, 153.0, 18.0, 129.6, 23.0, 138.0],
    [28.0, 28.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
    [31.0, 26.0, 18.0, 144.0, 22.0, 146.0, 18.0, 129.6, 22.0, 132.0],
    [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    [31.0, 28.0, 18.0, 144.0, 23.0, 153.0, 18.0, 129.6, 23.0, 138.0],
    [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    [31.0, 30.0, 21.0, 168.0, 26.0, 172.0, 21.0, 151.2, 26.0, 156.0],
    [31.0, 31.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    [31.0, 30.0, 20.0, 160.0, 25.0, 165.0, 20.0, 144.0, 25.0, 150.0],
    [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
  ].map(Object.freeze),
);
export const OFFICIAL_YEAR = Object.freeze([
  365.0, 352.0, 247.0, 1976.0, 299.0, 1993.0, 247.0, 1778.4, 299.0, 1794.0,
]);
export const YEAR_BALANCES = Object.freeze({
  2024: {
    source: "https://www.gov.kz/org/enbek/documents/details/673796?lang=ru",
    date: "07.06.2024",
    sha256: "4992cef7843f7c219998dc4b9055545686e914ce99f00e20552291fa30938acb",
    months: [
      [31.0, 29.0, 21.0, 168.0, 25.0, 167.0, 21.0, 151.2, 25.0, 150.0],
      [29.0, 29.0, 21.0, 168.0, 25.0, 167.0, 21.0, 151.2, 25.0, 150.0],
      [31.0, 27.0, 17.0, 136.0, 22.0, 146.0, 17.0, 122.4, 22.0, 132.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 28.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
      [30.0, 30.0, 20.0, 160.0, 25.0, 165.0, 20.0, 144.0, 25.0, 150.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 176.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 21.0, 168.0, 26.0, 172.0, 21.0, 151.2, 26.0, 156.0],
      [30.0, 30.0, 21.0, 168.0, 25.0, 167.0, 21.0, 151.2, 25.0, 150.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [30.0, 30.0, 21.0, 168.0, 26.0, 172.0, 21.0, 151.2, 26.0, 156.0],
      [31.0, 30.0, 21.0, 168.0, 25.0, 167.0, 21.0, 151.2, 25.0, 150.0],
    ],
    annual: [
      366.0, 353.0, 249.0, 1992.0, 301.0, 2007.0, 249.0, 1792.8, 301.0, 1806.0,
    ],
  },
  2025: {
    source: "https://www.gov.kz/org/enbek/documents/details/756543?lang=ru",
    date: "28.11.2024",
    sha256: "65e19c0f8a6b4e39b9182ead0169c0095933261a50df0d547e87a0074f3441fe",
    months: [
      [31.0, 29.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
      [28.0, 28.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
      [31.0, 27.0, 17.0, 136.0, 22.0, 148.0, 17.0, 122.4, 22.0, 132.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 28.0, 19.0, 152.0, 24.0, 158.0, 19.0, 136.8, 24.0, 144.0],
      [30.0, 30.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 21.0, 168.0, 25.0, 167.0, 21.0, 151.2, 25.0, 150.0],
      [30.0, 30.0, 21.0, 168.0, 26.0, 174.0, 21.0, 151.2, 26.0, 156.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 176.0, 22.0, 158.4, 26.0, 156.0],
      [30.0, 30.0, 20.0, 160.0, 25.0, 165.0, 20.0, 144.0, 25.0, 150.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    ],
    annual: [
      365.0, 352.0, 246.0, 1968.0, 298.0, 1990.0, 246.0, 1771.2, 298.0, 1788.0,
    ],
  },
  2026: {
    source: "https://www.gov.kz/org/enbek/documents/details/1034069?lang=ru",
    date: "29.06.2026",
    sha256: "5d9ad7f2ebeaf1c38c190c9fba2d282fe3753d615299e015d4e350c1465824a9",
    months: [
      [31.0, 29.0, 19.0, 152.0, 24.0, 158.0, 19.0, 136.8, 24.0, 144.0],
      [28.0, 28.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
      [31.0, 27.0, 18.0, 144.0, 22.0, 148.0, 18.0, 129.6, 22.0, 132.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 28.0, 17.0, 136.0, 22.0, 146.0, 17.0, 122.4, 22.0, 132.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 31.0, 21.0, 168.0, 26.0, 172.0, 21.0, 151.2, 26.0, 156.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 21.0, 168.0, 26.0, 172.0, 21.0, 151.2, 26.0, 156.0],
      [30.0, 30.0, 21.0, 168.0, 25.0, 167.0, 21.0, 151.2, 25.0, 150.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    ],
    annual: [
      365.0, 353.0, 247.0, 1976.0, 299.0, 1993.0, 247.0, 1778.4, 299.0, 1794.0,
    ],
  },
  2027: {
    status:
      "Опубликованный календарь Минтруда; отдельный подписанный акт переноса независимо не установлен",
    source: "https://www.gov.kz/org/enbek/documents/details/1119065?lang=ru",
    date: "25.12.2026",
    sha256: "edcde164410965dd4a2bcfb8effb51e876abce2054175c23a3502ccc7f54d60d",
    months: [
      [31.0, 29.0, 18.0, 144.0, 23.0, 153.0, 18.0, 129.6, 23.0, 138.0],
      [28.0, 28.0, 20.0, 160.0, 24.0, 160.0, 20.0, 144.0, 24.0, 144.0],
      [31.0, 26.0, 18.0, 144.0, 22.0, 146.0, 18.0, 129.6, 22.0, 132.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 28.0, 18.0, 144.0, 23.0, 153.0, 18.0, 129.6, 23.0, 138.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 21.0, 168.0, 26.0, 172.0, 21.0, 151.2, 26.0, 156.0],
      [31.0, 31.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 20.0, 160.0, 25.0, 165.0, 20.0, 144.0, 25.0, 150.0],
      [30.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
      [31.0, 30.0, 22.0, 176.0, 26.0, 174.0, 22.0, 158.4, 26.0, 156.0],
    ],
    annual: [
      365.0, 352.0, 247.0, 1976.0, 299.0, 1993.0, 247.0, 1778.4, 299.0, 1794.0,
    ],
  },
  2021: {
    source: "https://www.gov.kz/org/enbek/documents/details/95464?lang=ru",
    date: "28.11.2020",
    sha256: "31a9c841413566f39f1c67503d8b7b6244079eca8b7594ea6c221af71c9934d3",
    months: [
      [31, 29, 18, 144, 23, 153, 18, 129.6, 23, 138],
      [28, 28, 20, 160, 24, 160, 20, 144, 24, 144],
      [31, 27, 19, 152, 23, 153, 19, 136.8, 23, 138],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 28, 18, 144, 23, 153, 18, 129.6, 23, 138],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 20, 160, 25, 165, 20, 144, 25, 150],
      [31, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 31, 21, 168, 26, 172, 21, 151.2, 26, 156],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 28, 20, 160, 24, 160, 20, 144, 24, 144],
    ],
    annual: [365, 351, 245, 1960, 297, 1979, 245, 1764, 297, 1782],
    method: "xls",
    note: "Считано из скачанного XLS до сброса облачной среды; исходные байты нового архива не сохранены, хэш и строки зафиксированы.",
  },
  2022: {
    source: "https://www.gov.kz/org/enbek/documents/details/356226?lang=ru",
    date: "11.10.2022",
    sha256: "907dba2373f520aec6c69c46c0d87c0b528600aed394b988138681f7ddca5193",
    months: [
      [31, 29, 18, 144, 23, 153, 18, 129.6, 23, 138],
      [28, 28, 20, 160, 24, 160, 20, 144, 24, 144],
      [31, 27, 19, 152, 23, 153, 19, 136.8, 23, 138],
      [30, 30, 21, 168, 26, 172, 21, 151.2, 26, 156],
      [31, 28, 19, 152, 23, 155, 19, 136.8, 23, 138],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 20, 160, 24, 160, 20, 144, 24, 144],
      [31, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 20, 160, 25, 165, 20, 144, 25, 150],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 21, 168, 26, 172, 21, 151.2, 26, 156],
    ],
    annual: [365, 352, 246, 1968, 298, 1986, 246, 1771.2, 298, 1788],
    method: "xls",
    note: "Считано из скачанного XLS до сброса облачной среды; исходные байты нового архива не сохранены, хэш и строки зафиксированы.",
  },
  2023: {
    source: "https://www.gov.kz/org/enbek/documents/details/390080?lang=ru",
    date: "26.12.2022",
    sha256: "435a49a501312389b4f234a5fb31a649cc570674e161530b68c7c3ca2df837be",
    months: [
      [31, 29, 20, 160, 23, 155, 20, 144, 23, 138],
      [28, 28, 20, 160, 24, 160, 20, 144, 24, 144],
      [31, 27, 19, 152, 23, 153, 19, 136.8, 23, 138],
      [30, 30, 20, 160, 25, 165, 20, 144, 25, 150],
      [31, 28, 20, 160, 24, 160, 20, 144, 24, 144],
      [30, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [31, 30, 20, 160, 25, 165, 20, 144, 25, 150],
      [31, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [30, 30, 21, 168, 26, 172, 21, 151.2, 26, 156],
      [31, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 20, 160, 25, 167, 20, 144, 25, 150],
    ],
    annual: [365, 352, 246, 1968, 297, 1979, 246, 1771.2, 297, 1782],
    method: "xls",
    note: "Считано из скачанного XLS до сброса облачной среды; исходные байты нового архива не сохранены, хэш и строки зафиксированы.",
  },
  2015: {
    source: "https://www.gov.kz/org/enbek/documents/details/3208?lang=ru",
    date: "2015 (пример таблицы п.2.3)",
    method: "official_example",
    months: [
      [31, 29, 19, 152, 24, 158, 19, 136.8, 24, 144],
      [28, 28, 20, 160, 24, 160, 20, 144, 24, 144],
      [31, 27, 18, 144, 22, 148, 18, 129.6, 22, 132],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 28, 18, 144, 23, 153, 18, 129.6, 23, 138],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 20, 160, 25, 165, 20, 144, 25, 150],
      [30, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [31, 31, 22, 176, 27, 179, 22, 158.4, 27, 162],
      [30, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [31, 28, 20, 160, 24, 160, 20, 144, 24, 144],
    ],
    annual: [365, 351, 245, 1960, 297, 1979, 245, 1764, 297, 1782],
    note: "Таблица норм подтверждена, конкретные даты не подтверждены.",
  },
  2020: {
    source: "https://www.gov.kz/org/enbek/documents/details/3210?lang=ru",
    date: "06.12.2019",
    method: "rules",
    transferSource: "https://adilet.zan.kz/rus/docs/P1900000820",
    months: [
      [31, 29, 20, 160, 24, 160, 20, 144.0, 24, 144],
      [29, 29, 20, 160, 25, 165, 20, 144.0, 25, 150],
      [31, 27, 18, 144, 22, 148, 18, 129.6, 22, 132],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 28, 18, 144, 23, 153, 18, 129.6, 23, 138],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [31, 30, 20, 160, 25, 165, 20, 144.0, 25, 150],
      [30, 30, 22, 176, 26, 174, 22, 158.4, 26, 156],
      [31, 31, 22, 176, 27, 179, 22, 158.4, 27, 162],
      [30, 30, 21, 168, 25, 167, 21, 151.2, 25, 150],
      [31, 28, 20, 160, 24, 160, 20, 144.0, 24, 144],
    ],
    annual: [366, 352, 246, 1968, 298, 1986, 246, 1771.2, 298, 1788],
    note: "ZIP HTTP500; месяц рассчитан по тексту и постановлению №820, итоги сверены.",
  },
});
export const SUPPORTED_YEARS = Object.freeze([
  2020, 2021, 2022, 2023, 2024, 2025, 2026, 2027,
]);
export const NORM_YEARS = Object.freeze([2015, ...SUPPORTED_YEARS]);
export function officialNorm(month, mode, week = 40, year = 2027) {
  if (
    !Number.isInteger(month) ||
    month < 0 ||
    month > 11 ||
    !standardMode(mode) ||
    ![36, 40].includes(week)
  )
    throw Error("Неверный норматив");
  const row = YEAR_BALANCES[year]?.months[month];
  if (!row) return null;
  const i = week === 40 ? (mode === "six" ? 4 : 2) : mode === "six" ? 8 : 6;
  return {
    days: row[i],
    hours: row[i + 1],
    calendar: row[0],
    statutoryHolidays: row[0] - row[1],
  };
}
export function shiftHoursValid(h) {
  return Number.isFinite(h) && h >= 0.25 && h <= 24 && Number.isInteger(h * 4);
}
export function hoursForShifts(n, h) {
  if (!Number.isInteger(n) || n < 0 || !shiftHoursValid(h))
    throw Error("Некорректные часы смены");
  return n * h;
}
export const OFFICIAL_MONTHS = Object.freeze([
  18, 20, 18, 22, 18, 22, 21, 22, 22, 20, 22, 22,
]);
export const SIX_MONTHS = Object.freeze([
  23, 24, 22, 26, 23, 26, 26, 26, 26, 25, 26, 26,
]);
export const SIX_HOURS = Object.freeze([
  153, 160, 146, 174, 153, 174, 172, 174, 174, 165, 174, 174,
]);
export const SHIFT_PRESETS = Object.freeze([2, 14, 15, 21, 22, 28, 29, 30, 31]);
export const standardMode = (m) => m === "std" || m === "six";
export const HOLIDAYS = Object.freeze({
  "2027-01-01": "Новый год",
  "2027-01-02": "Новый год",
  "2027-03-08": "Международный женский день",
  "2027-03-15": "День Конституции",
  "2027-03-21": "Наурыз мейрамы",
  "2027-03-22": "Наурыз мейрамы",
  "2027-03-23": "Наурыз мейрамы",
  "2027-05-01": "Праздник единства народа Казахстана",
  "2027-05-07": "День защитника Отечества",
  "2027-05-09": "День Победы",
  "2027-07-06": "День Столицы",
  "2027-10-25": "День Республики",
  "2027-12-16": "День Независимости",
});
export const SPECIAL = Object.freeze({
  "2027-01-07": "Православное Рождество",
  "2027-05-16": "Первый день Курбан-айта",
});
export const TRANSFERS = Object.freeze({
  "2027-07-05": "Перенос с 3 июля",
  "2027-12-17": "Перенос с 11 декабря",
  "2027-01-04": "Перенос с 2 января",
  "2027-03-24": "Перенос с 21 марта",
  "2027-05-03": "Перенос с 1 мая",
  "2027-05-10": "Перенос с 9 мая",
});
export const SIX_TRANSFERS = Object.freeze({
  "2027-03-24": "Перенос с 21 марта",
  "2027-05-10": "Перенос с 9 мая",
});
// Ministry publication 2026-12-25. A separate signed transfer order was not independently established.
export const SOURCE_2027 = Object.freeze({
  url: "https://www.gov.kz/org/enbek/documents/details/1119065?lang=ru",
  published: "2026-12-25",
  status:
    "Опубликованный календарь Минтруда; отдельный подписанный акт переноса независимо не установлен",
});
export const DISPUTED = Object.freeze({});
const HIST_HOLIDAYS = Object.freeze({
  "2024-01-01": "Новый год",
  "2024-01-02": "Новый год",
  "2024-03-08": "Международный женский день",
  "2024-03-21": "Наурыз мейрамы",
  "2024-03-22": "Наурыз мейрамы",
  "2024-03-23": "Наурыз мейрамы",
  "2024-05-01": "Праздник единства народа Казахстана",
  "2024-05-07": "День защитника Отечества",
  "2024-05-09": "День Победы",
  "2024-07-06": "День Столицы",
  "2024-10-25": "День Республики",
  "2024-12-16": "День Независимости",
  "2024-08-30": "День Конституции",
  "2025-01-01": "Новый год",
  "2025-01-02": "Новый год",
  "2025-03-08": "Международный женский день",
  "2025-03-21": "Наурыз мейрамы",
  "2025-03-22": "Наурыз мейрамы",
  "2025-03-23": "Наурыз мейрамы",
  "2025-05-01": "Праздник единства народа Казахстана",
  "2025-05-07": "День защитника Отечества",
  "2025-05-09": "День Победы",
  "2025-07-06": "День Столицы",
  "2025-10-25": "День Республики",
  "2025-12-16": "День Независимости",
  "2025-08-30": "День Конституции",
  "2026-01-01": "Новый год",
  "2026-01-02": "Новый год",
  "2026-03-08": "Международный женский день",
  "2026-03-21": "Наурыз мейрамы",
  "2026-03-22": "Наурыз мейрамы",
  "2026-03-23": "Наурыз мейрамы",
  "2026-05-01": "Праздник единства народа Казахстана",
  "2026-05-07": "День защитника Отечества",
  "2026-05-09": "День Победы",
  "2026-07-06": "День Столицы",
  "2026-10-25": "День Республики",
  "2026-12-16": "День Независимости",
  "2020-01-01": "Новый год",
  "2020-01-02": "Новый год",
  "2020-03-08": "Международный женский день",
  "2020-03-21": "Наурыз мейрамы",
  "2020-03-22": "Наурыз мейрамы",
  "2020-03-23": "Наурыз мейрамы",
  "2020-05-01": "Праздник единства народа Казахстана",
  "2020-05-07": "День защитника Отечества",
  "2020-05-09": "День Победы",
  "2020-07-06": "День Столицы",
  "2020-08-30": "День Конституции",
  "2020-12-16": "День Независимости",
  "2020-12-01": "День Первого Президента",
  "2020-12-17": "День Независимости",
  "2021-01-01": "Новый год",
  "2021-01-02": "Новый год",
  "2021-03-08": "Международный женский день",
  "2021-03-21": "Наурыз мейрамы",
  "2021-03-22": "Наурыз мейрамы",
  "2021-03-23": "Наурыз мейрамы",
  "2021-05-01": "Праздник единства народа Казахстана",
  "2021-05-07": "День защитника Отечества",
  "2021-05-09": "День Победы",
  "2021-07-06": "День Столицы",
  "2021-08-30": "День Конституции",
  "2021-12-16": "День Независимости",
  "2021-12-01": "День Первого Президента",
  "2021-12-17": "День Независимости",
  "2022-01-01": "Новый год",
  "2022-01-02": "Новый год",
  "2022-03-08": "Международный женский день",
  "2022-03-21": "Наурыз мейрамы",
  "2022-03-22": "Наурыз мейрамы",
  "2022-03-23": "Наурыз мейрамы",
  "2022-05-01": "Праздник единства народа Казахстана",
  "2022-05-07": "День защитника Отечества",
  "2022-05-09": "День Победы",
  "2022-07-06": "День Столицы",
  "2022-08-30": "День Конституции",
  "2022-12-16": "День Независимости",
  "2022-10-25": "День Республики",
  "2023-01-01": "Новый год",
  "2023-01-02": "Новый год",
  "2023-03-08": "Международный женский день",
  "2023-03-21": "Наурыз мейрамы",
  "2023-03-22": "Наурыз мейрамы",
  "2023-03-23": "Наурыз мейрамы",
  "2023-05-01": "Праздник единства народа Казахстана",
  "2023-05-07": "День защитника Отечества",
  "2023-05-09": "День Победы",
  "2023-07-06": "День Столицы",
  "2023-08-30": "День Конституции",
  "2023-12-16": "День Независимости",
  "2023-10-25": "День Республики",
});
const HIST_SPECIAL = Object.freeze({
  "2024-01-07": "Православное Рождество",
  "2024-06-16": "Первый день Курбан-айта",
  "2025-01-07": "Православное Рождество",
  "2025-06-06": "Первый день Курбан-айта",
  "2026-01-07": "Православное Рождество",
  "2026-05-27": "Первый день Курбан-айта",
  "2020-01-07": "Православное Рождество",
  "2020-07-31": "Первый день Курбан-айта",
  "2021-01-07": "Православное Рождество",
  "2021-07-20": "Первый день Курбан-айта",
  "2022-01-07": "Православное Рождество",
  "2022-07-09": "Первый день Курбан-айта",
  "2023-01-07": "Православное Рождество",
  "2023-06-28": "Первый день Курбан-айта",
});
const HIST_TRANS5 = Object.freeze({
  "2024-03-25": "Перенос с 23 марта",
  "2024-05-08": "Перенос с 4 мая",
  "2024-07-08": "Перенос с 6 июля",
  "2025-01-03": "Перенос с 5 января (перенос выходного)",
  "2025-03-10": "Перенос с 8 марта",
  "2025-03-24": "Перенос с 22 марта",
  "2025-03-25": "Перенос с 23 марта",
  "2025-07-07": "Перенос с 6 июля",
  "2025-09-01": "Перенос с 30 августа",
  "2025-10-27": "Перенос с 25 октября",
  "2026-03-09": "Перенос с 8 марта",
  "2026-03-24": "Перенос с 21 марта",
  "2026-03-25": "Перенос с 22 марта",
  "2026-05-11": "Перенос с 9 мая",
  "2026-10-26": "Перенос с 25 октября",
  "2020-01-03": "Перенос выходного с 5 января",
  "2020-03-09": "Перенос выходного с 8 марта",
  "2020-03-24": "Перенос выходного с 21 марта",
  "2020-03-25": "Перенос выходного с 22 марта",
  "2020-05-08": "Перенос выходного с 11 мая",
  "2020-08-31": "Перенос выходного с 30 августа",
  "2020-12-18": "Перенос выходного с 20 декабря",
  "2021-01-04": "Перенос выходного с 2 января",
  "2021-03-24": "Перенос выходного с 21 марта",
  "2021-05-03": "Перенос выходного с 1 мая",
  "2021-05-10": "Перенос выходного с 9 мая",
  "2021-07-05": "Перенос выходного с 3 июля",
  "2022-01-03": "Перенос выходного с 1 января",
  "2022-01-04": "Перенос выходного с 2 января",
  "2022-03-07": "Перенос выходного с 5 марта",
  "2022-05-02": "Перенос выходного с 1 мая",
  "2022-05-10": "Перенос выходного с 7 мая",
  "2022-08-29": "Перенос выходного с 27 августа",
  "2022-10-24": "Перенос выходного с 22 октября",
  "2023-01-03": "Перенос выходного с 1 января",
  "2023-05-08": "Перенос выходного с 7 мая",
  "2023-07-07": "Перенос выходного с 1 июля",
  "2023-12-18": "Перенос выходного с 16 декабря",
});
const HIST_TRANS6 = Object.freeze({
  "2025-01-03": "Перенос с 5 января (перенос выходного)",
  "2025-03-24": "Перенос с 23 марта",
  "2025-07-07": "Перенос с 6 июля",
  "2026-03-09": "Перенос с 8 марта",
  "2026-03-24": "Перенос с 22 марта",
  "2026-10-26": "Перенос с 25 октября",
  "2020-01-03": "Перенос выходного с 5 января",
  "2020-03-09": "Перенос выходного с 8 марта",
  "2020-03-24": "Перенос выходного с 22 марта",
  "2020-08-31": "Перенос выходного с 30 августа",
  "2020-12-18": "Перенос выходного с 20 декабря",
  "2021-03-24": "Перенос выходного с 21 марта",
  "2021-05-10": "Перенос выходного с 9 мая",
  "2022-01-03": "Перенос выходного с 2 января",
  "2022-05-02": "Перенос выходного с 1 мая",
  "2023-01-03": "Перенос выходного с 1 января",
  "2023-05-08": "Перенос выходного с 7 мая",
});
const HIST_WORK5 = Object.freeze({
  "2027-07-03": "Рабочая суббота вместо 5 июля",
  "2027-12-11": "Рабочая суббота вместо 17 декабря",
  "2024-05-04": "Рабочая суббота вместо 8 мая",
  "2025-01-05": "Рабочее воскресенье вместо 3 января",
  "2020-01-05": "Рабочий день вместо 3 января",
  "2020-05-11": "Рабочий день вместо 8 мая",
  "2020-12-20": "Рабочий день вместо 18 декабря",
  "2021-07-03": "Рабочая суббота вместо 5 июля",
  "2022-03-05": "Рабочая суббота вместо 7 марта",
  "2022-08-27": "Рабочая суббота вместо 29 августа",
  "2022-10-22": "Рабочая суббота вместо 24 октября",
  "2023-07-01": "Рабочая суббота вместо 7 июля",
});
const HIST_WORK6 = Object.freeze({
  "2025-01-05": "Рабочее воскресенье вместо 3 января",
  "2020-01-05": "Рабочий день вместо 3 января",
  "2020-12-20": "Рабочий день вместо 18 декабря",
});
export const isHoliday = (k) =>
  projection(k,"std")?.kind==="holiday" || !!(HOLIDAYS[k] || SPECIAL[k] || HIST_HOLIDAYS[k] || HIST_SPECIAL[k]);
const holidayName = (k) => HOLIDAYS[k] || HIST_HOLIDAYS[k] || "";
const specialName = (k) => SPECIAL[k] || HIST_SPECIAL[k] || "";
const transferName = (k, m) =>
  (m === "six"
    ? SIX_TRANSFERS[k] || HIST_TRANS6[k]
    : TRANSFERS[k] || HIST_TRANS5[k]) || "";
const workName = (k, m) => (m === "six" ? HIST_WORK6[k] : HIST_WORK5[k]) || "";
const MS = 86400000;
export function parseISO(s) {
  if (typeof s !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return null;
  const [y, m, d] = s.split("-").map(Number);
  if (y < 1900 || y > 2100) return null;
  const t = Date.UTC(y, m - 1, d);
  let dt = new Date(t);
  return dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
    ? t
    : null;
}
export function iso(t) {
  return new Date(t).toISOString().slice(0, 10);
}
export function addDays(t, n) {
  return t + n * MS;
}
export function monthBounds(y, m) {
  if (
    !Number.isInteger(y) ||
    !Number.isInteger(m) ||
    y < 1900 ||
    y > 2100 ||
    m < 0 ||
    m > 11
  )
    throw Error("Недопустимый месяц");
  return [Date.UTC(y, m, 1), Date.UTC(y, m + 1, 0)];
}
export function positiveMod(n, m) {
  return ((n % m) + m) % m;
}
export function shiftValid(c) {
  return (
    c &&
    parseISO(c.anchor) !== null &&
    Number.isInteger(c.on) &&
    Number.isInteger(c.off) &&
    c.on >= 1 &&
    c.on <= 180 &&
    c.off >= 1 &&
    c.off <= 180 &&
    (c.phase === undefined || c.phase === "work" || c.phase === "off")
  );
}
export function shiftStatus(t, c) {
  if (!shiftValid(c)) throw Error("Настройте график");
  return positiveMod(
    (t - parseISO(c.anchor)) / MS + (c.phase === "off" ? c.on : 0),
    c.on + c.off,
  ) < c.on
    ? "work"
    : "off";
}
function baseDay(t, mode, c) {
  const key = iso(t),
    y = new Date(t).getUTCFullYear(),
    d = new Date(t).getUTCDay();
  const projected=y>2027&&c?.forecast&&projection(key,mode);
  if(projected&&standardMode(mode))return {...projected,estimated:true};
  let event =
    (projected?.kind==="holiday" ? projected.event : "") ||
    holidayName(key) ||
    specialName(key) ||
    transferName(key, mode) ||
    workName(key, mode) ||
    "";
  if (mode === "shift") {
    const k = shiftStatus(t, c);
    if (event && !isHoliday(key)) event = "Справочно · 5/2 · " + event;
    return {
      kind: k,
      event,
      holiday: isHoliday(key),
      travel: travelStatus(t, c),
      disputed: false,
      label: k === "work" ? "Смена" : "Отдых",
    };
  }
  if (!SUPPORTED_YEARS.includes(y))
    return {
      kind: "unknown",
      event: "Официальные данные для этого года отсутствуют",
      label: "Нет данных",
    };
  if (holidayName(key)) return { kind: "holiday", event, label: "Праздник" };
  if (specialName(key))
    return { kind: "holiday", event, label: "Особый выходной" };
  if (transferName(key, mode))
    return { kind: "transfer", event, label: "Перенос" };
  if (workName(key, mode))
    return { kind: "work", event, label: "Рабочий (перенос)" };
  if (d === 0 || (mode !== "six" && d === 6))
    return { kind: "off", event: "Обычный выходной", label: "Выходной" };
  return {
    kind: "work",
    event:
      mode === "six" && d === 6
        ? "Рабочая суббота · в модели 40 ч/неделя 5 часов"
        : "Обычный рабочий день",
    label: "Рабочий",
  };
}
export function summarize(a, b, mode, c) {
  if (
    !Number.isFinite(a) ||
    !Number.isFinite(b) ||
    b < a ||
    (b - a) / MS > 3660
  )
    throw Error("Укажите период до 10 лет, начало не позже конца");
  let r = {
    days: 0,
    work: 0,
    off: 0,
    holiday: 0,
    transfer: 0,
    unknown: 0,
    sixHours: 0,
  };
  for (let t = a; t <= b; t = addDays(t, 1)) {
    r.days++;
    let k = classify(t, mode, c).kind;
    r[k]++;
    if (mode === "six" && k === "work")
      r.sixHours += new Date(t).getUTCDay() === 6 ? 5 : 7;
  }
  const min = r.work,
    max = r.work + r.unknown,
    completePairs = 0;
  return {
    ...r,
    min,
    max,
    knownOff: r.off + r.holiday + r.transfer,
    minOff: r.days - max,
    maxOff: r.days - min,
    completePairs,
  };
}
export function monthGrid(y, m, mode, c) {
  const [a, b] = monthBounds(y, m);
  const blank = (new Date(a).getUTCDay() + 6) % 7,
    items = Array(blank).fill(null);
  for (let t = a; t <= b; t = addDays(t, 1))
    items.push({ t, day: new Date(t).getUTCDate(), ...classify(t, mode, c) });
  while (items.length % 7) items.push(null);
  return items;
}

export function travelValid(c) {
  return (
    c &&
    Number.isInteger(c.travelOut) &&
    Number.isInteger(c.travelBack) &&
    c.travelOut >= 0 &&
    c.travelBack >= 0 &&
    c.travelOut + c.travelBack <= c.off
  );
}
export function travelStatus(t, c) {
  if (!travelValid(c) || shiftStatus(t, c) === "work") return "none";
  const key = iso(t);
  const manual =
    c.travelManual && Object.prototype.hasOwnProperty.call(c.travelManual, key)
      ? c.travelManual[key]
      : undefined;
  if (["out", "back", "none"].includes(manual)) return manual;
  const pos =
    positiveMod(
      (t - parseISO(c.anchor)) / 86400000 + (c.phase === "off" ? c.on : 0),
      c.on + c.off,
    ) - c.on;
  return pos < c.travelBack
    ? "back"
    : pos >= c.off - c.travelOut
      ? "out"
      : "none";
}
export function travelCounts(a, b, c) {
  let out = 0,
    back = 0;
  for (let t = a; t <= b; t = addDays(t, 1)) {
    const k = classify(t, "shift", c).travel;
    if (k === "out") out++;
    if (k === "back") back++;
  }
  return { out, back, total: out + back };
}
export function holidayCount(a, b) {
  let n = 0;
  for (let t = a; t <= b; t = addDays(t, 1)) if (isHoliday(iso(t))) n++;
  return n;
}
export function moneyValid(n) {
  return (
    Number.isFinite(n) &&
    n >= 0 &&
    n <= 1000000000 &&
    Math.abs(n * 100 - Math.round(n * 100)) < 0.00001
  );
}
export function payEstimate({
  kind,
  rate,
  hours,
  norm,
  prorate = false,
  addons = [],
}) {
  if (
    !["hour", "salary"].includes(kind) ||
    !moneyValid(rate) ||
    !Number.isFinite(hours) ||
    hours < 0 ||
    hours > 744 ||
    !Array.isArray(addons) ||
    addons.length > 30
  )
    throw Error("Проверь сумму, часы и доплаты.");
  if (
    kind === "salary" &&
    prorate &&
    (!Number.isFinite(norm) || norm <= 0 || hours > norm)
  )
    throw Error(
      "Для пропорционального оклада нужны часы от 0 до официальной нормы. Сверхурочные не рассчитаны.",
    );
  const cents = Math.round(rate * 100),
    base =
      kind === "hour"
        ? hourCents(cents, hours)
        : prorate
          ? portion(cents, hours, norm)
          : cents;
  let total = base;
  const details = [];
  for (const a of addons) {
    if (
      !a ||
      typeof a.name !== "string" ||
      !a.name.trim() ||
      a.name.length > 60 ||
      !["fixed", "percent"].includes(a.type) ||
      !moneyValid(a.value) ||
      (a.type === "percent" && a.value > 1000) ||
      typeof a.enabled !== "boolean"
    )
      throw Error("Проверь доплаты: название, тип и сумму.");
    const amount = a.enabled
      ? a.type === "fixed"
        ? Math.round(a.value * 100)
        : portion(base, a.value)
      : 0;
    total += amount;
    details.push({ name: a.name, amount: amount / 100 });
  }
  return { base: base / 100, total: total / 100, details };
}

export function workedHourValid(h) {
  return Number.isFinite(h) && h >= 0 && h <= 24 && Number.isInteger(h * 4);
}
export function attendance(t, mode, c) {
  const k = classify(t, mode, c);
  if (c?.days?.[iso(t)]?.plan != null) return c.days[iso(t)].plan;
  if (k.kind === "unknown") return null;
  if (k.kind !== "work") return 0;
  if (mode === "shift") return c.hours;
  if (c.week === 36) return mode === "six" ? 6 : 7.2;
  return mode === "six" ? (new Date(t).getUTCDay() === 6 ? 5 : 7) : 8;
}
// A recorded fact is already paid time. Only planned attendance loses a break.
export function paidPlan(hours,minutes=0) {
  if (!Number.isInteger(minutes) || minutes<0 || minutes>=1440 ||
      !Number.isFinite(hours) || hours<0 || hours>24 || (minutes && minutes>=hours*60))
    throw Error("Перерыв должен быть короче смены. Введите целые минуты.");
  return (Math.round(hours*60)-minutes)/60;
}
export function scheduledDailyHours(t,mode,c) {
  const gross=attendance(t,mode,c);
  if (!gross) return gross;
  const mins=c?.days?.[iso(t)]?.pause ?? (mode==="shift" ? c.pause ?? 0 : 0);
  return paidPlan(gross,mins);
}
export function payWindow(year,m,start=1,next=start) {
  function edge(month,day){
    if(!Number.isInteger(day)||day<1||day>31) throw Error("Начало периода от 1 до 31.");
    return Date.UTC(year,month,Math.min(day,new Date(Date.UTC(year,month+1,0)).getUTCDate()));
  }
  return [edge(m,start),edge(m+1,next)];
}
export function overtime(hours,limit,percent=0,rate=null) {
  if(!Number.isFinite(hours)||!Number.isFinite(limit))return {hours:null,extra:0};
  if(limit<0 || hours<0 || !moneyValid(percent) || percent>1000)throw Error("Проверьте параметры переработки.");
  const minutes=Math.max(0,Math.round((hours-limit)*60));
  if(!percent||!minutes||rate===null)return {hours:minutes/60,extra:0};
  if(!moneyValid(rate))throw Error("Проверьте ставку.");
  return {hours:minutes/60,extra:rounded(BigInt(minutes)*BigInt(Math.round(rate*100))*BigInt(Math.round(percent*100)),600000n)/100};
}
// Repeating minute fractions must not lose a tiyn at half-cent ties.
function hourCents(cents,hours){
  const minutes=Math.round(hours*60);
  return Math.abs(hours*60-minutes)<0.0001
    ? rounded(BigInt(cents)*BigInt(minutes),60n) : portion(cents,hours,1);
}
export function premiumCalc(a, b, mode, c, pay, rate) {
  if (
    !Number.isFinite(rate) ||
    rate < 0 ||
    !Number.isFinite(pay.multiplier) ||
    pay.multiplier < 1.5 ||
    pay.multiplier > 10
  )
    throw Error("Проверь часовую ставку и коэффициент от 1,5 до 10.");
  let holiday = 0,
    rest = 0,
    contract = 0,
    blocked = 0,
    adjust = 0,
    overrides = 0,
    manualHolidayHours = 0,
    unverified = 0;
  const map = pay.worked || {},
    manualHoliday = pay.holidayManual || {};
  for (let t = a; t <= b; t = addDays(t, 1)) {
    const key = iso(t),
      coverage = SUPPORTED_YEARS.includes(new Date(t).getUTCFullYear()),
      k = classify(t, mode, c),
      has =
        Object.prototype.hasOwnProperty.call(map, key) &&
        workedHourValid(map[key]),
      daily = scheduledDailyHours(t, mode, c);
    if (mode === "shift" && k.travel !== "none") {
      if (has) blocked++;
      continue;
    }
    if (coverage && mode !== "shift" && k.kind === "unknown") {
      if (has || pay.weekendEnabled) blocked++;
      continue;
    }
    if (!coverage) {
      if (pay.holidayEnabled) unverified++;
      const forecastHoliday=c?.forecast&&isHoliday(key);
      const manualFlag=has&&manualHoliday[key]===true;
      if (has && daily !== null && Number.isFinite(daily)) {
        overrides++;
        adjust += map[key] - daily;
      }
      if ((manualFlag||forecastHoliday)&&pay.holidayEnabled) {
        const paid=has?map[key]:pay.hoursMode==="manual"?0:daily;
        holiday += paid||0;
        if(manualFlag)manualHolidayHours += paid||0;
        continue;
      }
      if (k.kind === "unknown") continue;
      const h = has ? map[key] : pay.hoursMode === "manual" ? 0 : daily;
      if (!h) continue;
      if (has && (k.rest || k.kind !== "work") && pay.restEnabled) rest += h;
      else if ([0, 6].includes(new Date(t).getUTCDay()) && pay.weekendEnabled)
        contract += h;
      continue;
    }
    if (has) {
      overrides++;
      adjust += map[key] - daily;
    }
    const h = has ? map[key] : pay.hoursMode === "manual" ? 0 : daily;
    if (!h) continue;
    const holidayActual = isHoliday(key),
      personalRest = has && (k.rest || k.kind !== "work") && !holidayActual,
      weekend = [0, 6].includes(new Date(t).getUTCDay());
    if (holidayActual && pay.holidayEnabled) holiday += h;
    else if (personalRest && pay.restEnabled) rest += h;
    else if (weekend && pay.weekendEnabled && !holidayActual) contract += h;
  }
  const hours = holiday + rest + contract,
    extra =
      pay.compensation === "rest"
        ? 0
        : premiumCents(hours, rate, pay.multiplier) / 100;
  return {
    holiday,
    rest,
    contract,
    hours,
    extra,
    blocked,
    adjust,
    overrides,
    manualHolidayHours,
    unverified,
  };
}

export function indexedRate(rate, enabled, percent, baseline, year, month) {
  if (!moneyValid(rate)) throw Error("Неверная базовая ставка.");
  if (!enabled) return { rate, count: 0 };
  if (
    !Number.isFinite(percent) ||
    percent < 0 ||
    percent > 100 ||
    !/^\d{4}-\d{2}$/.test(baseline)
  )
    throw Error("Проверь процент и месяц базовой ставки.");
  const t = parseISO(baseline + "-01");
  if (t === null) throw Error("Неверный базовый месяц.");
  const b = new Date(t),
    diff = (year - b.getUTCFullYear()) * 12 + month - b.getUTCMonth(),
    count = Math.max(0, Math.floor(diff / 12));
  let x = Math.round(rate * 100);
  for (let i = 0; i < count; i++) {
    x = portion(x, percent, 100, 100);
    if (x > 100000000000) throw Error("Индексированная ставка вне диапазона.");
  }
  return { rate: x / 100, count };
}
export function deductionEstimate(gross, base, rows) {
  if (
    !Number.isFinite(gross) ||
    gross < 0 ||
    !Number.isFinite(base) ||
    base < 0 ||
    !Array.isArray(rows) ||
    rows.length > 30
  )
    throw Error("Неверная сумма удержаний.");
  let total = 0;
  const details = [];
  for (const r of rows) {
    if (
      !r ||
      typeof r.name !== "string" ||
      !r.name.trim() ||
      r.name.length > 60 ||
      !["fixed", "percent"].includes(r.type) ||
      !["gross", "base"].includes(r.basis) ||
      !moneyValid(r.value) ||
      (r.type === "percent" && r.value > 100) ||
      typeof r.enabled !== "boolean"
    )
      throw Error("Проверь удержания: название, сумму и основу.");
    const cents = r.enabled
      ? Math.round(
          r.type === "fixed"
            ? r.value * 100
            : (Math.round((r.basis === "base" ? base : gross) * 100) *
                r.value) /
                100,
        )
      : 0;
    total += cents;
    details.push({ name: r.name, amount: cents / 100 });
  }
  const g = Math.round(gross * 100);
  if (total > g) throw Error("Удержания больше начисленной суммы.");
  return {
    gross: g / 100,
    total: total / 100,
    net: (g - total) / 100,
    details,
  };
}

export function validMonth(m) {
  return (
    typeof m === "string" &&
    /^\d{4}-\d{2}$/.test(m) &&
    parseISO(m + "-01") !== null
  );
}
export function asOf(versions, m, readonly = false) {
  if (!validMonth(m) || !Array.isArray(versions)) return null;
  let best = null;
  for (const v of versions)
    if (
      v &&
      validMonth(v.effective) &&
      v.effective <= m &&
      (!best || v.effective > best.effective)
    )
      best = v;
  return best && !readonly ? JSON.parse(JSON.stringify(best)) : best;
}
export function versionUpsert(versions, effective, value, confirm = false) {
  if (
    !validMonth(effective) ||
    !Array.isArray(versions) ||
    !value ||
    typeof value !== "object"
  )
    throw Error("Неверная дата или запись.");
  const exists = versions.some((v) => v.effective === effective),
    historical = versions.some((v) => v.effective > effective);
  if ((exists || historical) && !confirm)
    throw Error("Подтверди изменение исторической записи.");
  const copy = versions
    .filter((v) => v.effective !== effective)
    .map((v) => JSON.parse(JSON.stringify(v)));
  copy.push({ effective, value: JSON.parse(JSON.stringify(value)) });
  return copy.sort((a, b) => a.effective.localeCompare(b.effective));
}
export function monthOf(t) {
  return iso(t).slice(0, 7);
}
export function splitMonths(a, b) {
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a || b - a > 3660 * MS)
    throw Error("Неверный период (до 10 лет).");
  const out = [];
  for (let x = a; x <= b; ) {
    const d = new Date(x),
      end = Math.min(b, Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0));
    out.push({ month: monthOf(x), a: x, b: end });
    x = addDays(end, 1);
  }
  return out;
}
export function summarizeTimeline(a, b, versions, start) {
  const out = {
    days: 0,
    min: 0,
    max: 0,
    minOff: 0,
    maxOff: 0,
    unknown: 0,
    unavailable: 0,
  };
  for (const seg of splitMonths(a, b)) {
    const v = seg.month >= start ? asOf(versions, seg.month, true) : null;
    if (
      !v ||
      (standardMode(v.value.mode) &&
        !SUPPORTED_YEARS.includes(Number(seg.month.slice(0, 4))) && !(v.value.forecast && seg.month>="2028"))
    ) {
      const n = (seg.b - seg.a) / MS + 1;
      out.days += n;
      out.unavailable += n;
      continue;
    }
    const r = summarize(seg.a, seg.b, v.value.mode, v.value);
    for (const k of ["days", "min", "max", "minOff", "maxOff", "unknown"])
      out[k] += r[k];
  }
  return out;
}
const backupEnum = (x, vals) => vals.includes(x);
const plain = (x) =>
  x &&
  typeof x === "object" &&
  !Array.isArray(x) &&
  Object.getPrototypeOf(x) === Object.prototype;
function validateDateMap(input, kind) {
  if (input === undefined) return {};
  if (!plain(input) || Object.keys(input).length > 40200)
    throw Error("Некорректные отметки дат.");
  const out = {};
  for (const [k, v] of Object.entries(input)) {
    if (kind === "month") {
      if (
        !validMonth(k) ||
        !(v === null || (Number.isFinite(v) && v >= 0 && v <= 744))
      )
        throw Error("Некорректные часы месяца.");
    } else {
      if (parseISO(k) === null) throw Error("Некорректная дата.");
      if (kind === "work" && !workedHourValid(v))
        throw Error("Некорректные часы даты.");
      if (kind === "travel" && !backupEnum(v, ["out", "back", "none"]))
        throw Error("Некорректная дорога.");
      if (kind === "holiday" && v !== true)
        throw Error("Некорректная отметка праздника.");
    }
    out[k] = v;
  }
  return out;
}
function validateScheduleBackup(x) {
  if (
    !plain(x) ||
    !backupEnum(x.mode, ["std", "six", "shift"]) ||
    !shiftValid(x) ||
    !shiftHoursValid(x.hours) ||
    !travelValid(x) ||
    ![36, 40].includes(x.week)
  )
    throw Error("Некорректный график.");
  if(Object.hasOwn(x,"pause"))paidPlan(x.hours,x.pause);
  return {
    ...(Object.hasOwn(x,"pause")?{pause:x.pause}:{}),
    mode: x.mode,
    anchor: x.anchor,
    on: x.on,
    off: x.off,
    phase: x.phase || "work",
    week: x.week,
    hours: x.hours,
    travelOut: x.travelOut,
    travelBack: x.travelBack,
  };
}
function validateRows(rows, deduction = false) {
  if (!Array.isArray(rows) || rows.length > 30)
    throw Error("Слишком много доплат/удержаний.");
  return rows.map((a) => {
    if (
      !plain(a) ||
      typeof a.name !== "string" ||
      !a.name.trim() ||
      a.name.length > 60 ||
      !backupEnum(a.type, ["fixed", "percent"]) ||
      !moneyValid(a.value) ||
      (a.type === "percent" && a.value > (deduction ? 100 : 1000)) ||
      typeof a.enabled !== "boolean" ||
      (deduction && !backupEnum(a.basis, ["gross", "base", "after"]))
    )
      throw Error("Некорректная доплата или удержание.");
    return {
      name: a.name,
      type: a.type,
      value: a.value,
      enabled: a.enabled,
      ...(deduction ? { basis: a.basis } : {}),
    };
  });
}
function validatePayBackup(x) {
  if (
    !plain(x) ||
    !backupEnum(x.kind, ["hour", "salary"]) ||
    !(x.rate === null || moneyValid(x.rate)) ||
    !backupEnum(x.hoursMode, ["schedule", "manual"]) ||
    !backupEnum(x.basis, ["std40", "std36", "six40", "six36"]) ||
    !backupEnum(x.compensation, ["pay", "rest"]) ||
    !backupEnum(x.salaryRateMode, ["manual", "norm"]) ||
    !Number.isFinite(x.multiplier) ||
    x.multiplier < 1.5 ||
    x.multiplier > 10 ||
    !(x.premiumRate === null || moneyValid(x.premiumRate)) ||
    !Number.isFinite(x.indexPercent) ||
    x.indexPercent < 0 ||
    x.indexPercent > 100 ||
    !validMonth(x.indexBase)
  )
    throw Error("Некорректная версия оплаты.");
  for (const k of [
    "prorate",
    "annual",
    "holidayEnabled",
    "restEnabled",
    "weekendEnabled",
    "indexEnabled",
  ])
    if (typeof x[k] !== "boolean")
      throw Error("Некорректная настройка оплаты.");
  const out = {};
  for (const k of [
    "kind",
    "rate",
    "hoursMode",
    "basis",
    "prorate",
    "annual",
    "holidayEnabled",
    "restEnabled",
    "weekendEnabled",
    "multiplier",
    "compensation",
    "salaryRateMode",
    "premiumRate",
    "indexEnabled",
    "indexPercent",
    "indexBase",
  ])
    out[k] = x[k];
  if(Object.hasOwn(x,"period")){
    const v=x.period;
    if(!plain(v)||Object.keys(v).length!==3||!Number.isInteger(v.anchor)||v.anchor<1||v.anchor>31||
       !(v.limit===null || (moneyValid(v.limit)&&v.limit<=744&&Number.isInteger(v.limit*4))) ||
       !moneyValid(v.percent)||v.percent>1000 || (x.kind!=="hour"&&v.percent!==0))
      throw Error("Проверьте границу периода, норму и надбавку.");
    out.period={anchor:v.anchor,limit:v.limit,percent:v.percent};
  }
  if (x.kz !== undefined) out.kz = taxOptions(x.kz);
  out.addons = validateRows(x.addons);
  out.deductions = validateRows(x.deductions, true);
  return out;
}
function validateVersions(a, fn) {
  if (!Array.isArray(a) || a.length > 1320)
    throw Error("Некорректная история.");
  const seen = new Set();
  return a
    .map((v) => {
      if (!plain(v) || !validMonth(v.effective) || seen.has(v.effective))
        throw Error("Повтор или неправильная дата версии.");
      seen.add(v.effective);
      return { effective: v.effective, value: fn(v.value) };
    })
    .sort((a, b) => a.effective.localeCompare(b.effective));
}
export function validateBackup(text) {
  if (
    typeof text !== "string" ||
    new TextEncoder().encode(text).length > 1048576
  )
    throw Error("Файл больше 1 МБ или неверный.");
  let x;
  try {
    x = JSON.parse(text);
  } catch {
    throw Error("Неверный JSON.");
  }
  if (
    !plain(x) ||
    x.format !== "calendar-kz-local-v1" ||
    !plain(x.history) ||
    x.history.schema !== 1
  )
    throw Error("Неподдерживаемый формат резервной копии.");
  const h = x.history;
  if (
    !validMonth(h.start) ||
    typeof h.showAd !== "boolean" ||
    !backupEnum(h.theme, ["system", "light", "dark"]) ||
    !backupEnum(h.accent, ["teal", "navy", "amber"])
  )
    throw Error("Некорректные настройки календаря.");
  return {
    schema: 1,
    start: h.start,
    schedules: validateVersions(h.schedules, validateScheduleBackup),
    pays: validateVersions(h.pays, validatePayBackup),
    worked: validateDateMap(h.worked, "work"),
    travelManual: validateDateMap(h.travelManual, "travel"),
    manualByMonth: validateDateMap(h.manualByMonth, "month"),
    holidayManual: validateDateMap(h.holidayManual, "holiday"),
    showAd: h.showAd,
    theme: h.theme,
    accent: h.accent,
  };
}

// Decimal ratios. Round each payment to the nearest tiyn, ties up.
function decimal(n) {
  const [s, e = "0"] = String(n).split("e"),
    [a, b = ""] = s.split("."),
    power = b.length - Number(e);
  return [
    BigInt(a + b) * 10n ** BigInt(Math.max(0, -power)),
    10n ** BigInt(Math.max(0, power)),
  ];
}
function rounded(n, d) {
  return Number((2n * n + d) / (2n * d));
}
function portion(cents, value, divisor = 100, offset = 0) {
  const [n, d] = decimal(value),
    [u, v] = decimal(divisor);
  return rounded(BigInt(cents) * (n + BigInt(offset) * d) * v, d * u);
}
export function actualHours(hours, adjust) {
  return Number.isFinite(hours)
    ? Math.round((hours + adjust) * 1e6) / 1e6 || 0
    : hours;
}
export const defaultsKZ = {
  standard: false,
  opv: true,
  medical: true,
  ipn: true,
  relief: false,
  children: "0",
  custom: 0,
  confirmed: null,
  ytd: null,
  period: "",
};
export function taxOptions(x) {
  const v = { ...defaultsKZ };
  if (x === undefined) return v;
  if (!plain(x)) throw Error("Проверь настройки удержаний");
  for (const k of Object.keys(v)) v[k] = x[k];
  if (
    !["standard", "opv", "medical", "ipn", "relief"].every(
      (k) => typeof v[k] === "boolean",
    ) ||
    !["0", "1", "2", "3", "percent", "fixed"].includes(v.children) ||
    !moneyValid(v.custom) ||
    (v.children === "percent" && v.custom > 100) ||
    ![v.confirmed, v.ytd].every((z) => z === null || moneyValid(z)) ||
    !(v.period === "" || validMonth(v.period))
  )
    throw Error("Проверь суммы, проценты и период удержаний.");
  return v;
}
export function payroll(gross, base, rows, settings, period, previous = null) {
  const v = taxOptions(settings),
    year = Number(period.slice(0, 4)),
    jan = period.endsWith("-01");
  const [mrp, min] = { 2026: [4325, 85000], 2027: [4693, 110000] }[year] || [];
  const standard = !!mrp && v.standard,
    g = Math.round(gross * 100),
    details = [];
  let total = 0;
  function take(name, basis, nominal, amount) {
    details.push({
      name,
      basis: basis / 100,
      nominal,
      amount: amount / 100,
      effective: g ? (100 * amount) / g : 0,
    });
    total += amount;
  }
  function contribution(name, on, cap, pct) {
    if (standard && on) {
      const b = Math.min(g, cap * min * 100);
      take(name, b, pct + "%", portion(b, pct));
    }
  }
  contribution("ОПВ", v.opv, 50, 10);
  contribution("ВОСМС", v.medical, 20, 2);
  const relief =
    standard && v.relief && v.ipn ? Math.min(g - total, 3000 * mrp) : 0;
  const taxable = g - total - relief;
  const before = jan
    ? 0
    : v.period === period && v.ytd !== null
      ? v.ytd
      : previous;
  const partial = standard && v.ipn && before === null;
  const start = Math.round((before ?? 0) * 100),
    limit = 850000 * mrp;
  const tax = (y) =>
    rounded(
      BigInt(Math.min(y, limit)) * 10n + BigInt(Math.max(0, y - limit)) * 15n,
      100n,
    );
  if (standard && v.ipn)
    take(
      "ИПН",
      taxable,
      start >= limit ? "15%" : start + taxable > limit ? "10% / 15%" : "10%",
      tax(start + taxable) - tax(start),
    );
  const net = g - total;
  if (v.children !== "0") {
    const fixed = v.children === "fixed",
      b = fixed || v.confirmed === null ? net : Math.round(v.confirmed * 100);
    const pct = { 1: 25, 3: 50 }[v.children] ?? v.custom;
    take(
      "Алименты",
      b,
      fixed ? "фикс." : v.children === "2" ? "⅓" : pct + "%",
      fixed
        ? Math.round(v.custom * 100)
        : v.children === "2"
          ? rounded(BigInt(b), 3n)
          : portion(b, pct),
    );
  }
  for (const row of validateRows(rows, true)) {
    if (!row.enabled) continue;
    const b =
      row.basis === "after"
        ? net
        : row.basis === "base"
          ? Math.round(base * 100)
          : g;
    take(
      row.name,
      b,
      row.type === "fixed" ? "фикс." : row.value + "%",
      row.type === "fixed"
        ? Math.round(row.value * 100)
        : portion(b, row.value),
    );
  }
  if (total > g)
    throw Error("Удержания превышают начисления. Проверь суммы и повторы.");
  return {
    standard,
    partial,
    gross: g / 100,
    net: (g - total) / 100,
    total: total / 100,
    details,
    relief: relief / 100,
    taxable: taxable / 100,
    before,
    after: net / 100,
    cumulative: standard && v.ipn && !partial ? (start + taxable) / 100 : null,
  };
}
function premiumCents(hours, rate, multiplier) {
  const [h, i] = decimal(hours),
    [r, s] = decimal(rate),
    [m, n] = decimal(multiplier);
  const minutes=Math.round(hours*60);
  if(Math.abs(hours*60-minutes)<0.0001)
    return rounded(BigInt(minutes)*r*(m-n)*100n,60n*s*n);
  return rounded(h * r * (m - n) * 100n, i * s * n);
}

export const categories = {
  auto: "По графику",
  work: "Работа",
  off: "Выходной",
  travel: "Дорога",
  vacation: "Отпуск",
  training: "Обучение",
  sick: "Больничный",
  other: "Другое",
};
export function classify(t, mode, c) {
  const original = baseDay(t, mode, c),
    edit = c?.days?.[iso(t)];
  if (!edit) return original;
  if (edit.status === "auto" && edit.plan === null) return original;
  if (edit.status === "auto")
    return {
      ...original,
      kind: edit.plan > 0 ? "work" : "off",
      label: edit.plan > 0 ? "Личная смена" : "Выходной",
      rest: original.kind === "off" || original.kind === "transfer",
      holiday: isHoliday(iso(t)),
    };
  const active = ["work", "training"].includes(edit.status) || edit.plan > 0;
  return {
    ...original,
    kind: active ? "work" : "off",
    label: categories[edit.status],
    travel: "none",
    holiday: isHoliday(iso(t)),
    rest: original.kind === "off" || original.kind === "transfer",
  };
}
export function personalPlan(a, b, c, base) {
  let delta = 0;
  for (const key of Object.keys(c.days || {})) {
    const t = parseISO(key);
    if (t < a || t > b) continue;
    delta +=
      scheduledDailyHours(t, c.mode, c) -
      scheduledDailyHours(t, c.mode, { ...c, days: null });
  }
  return actualHours(base, delta);
}
export function decode(text) {
  const fail = () => {
    throw Error("Неизвестные или повреждённые данные. Исходник сохранён.");
  };
  if (
    typeof text !== "string" ||
    new TextEncoder().encode(text).length > 1048576
  )
    fail();
  const x = JSON.parse(text),
    h = x?.history;
  if (
    !plain(x) ||
    !plain(h) ||
    Object.keys(x).length !== 2 ||
    ![1, 2].includes(h.schema) ||
    x.format !== "calendar-kz-local-v" + h.schema
  )
    fail();
  const { days = {}, revision = 0, view = 1, accounts, ...legacy } = h;
  if(accounts!==undefined){
    if(h.schema!==2)fail();
    checkAccounts(accounts,h.start);
  }
  if (h.schema === 1 && ["days", "revision", "view"].some((k) => k in h))
    fail();
  if (h.schema === 2 && !["days", "revision", "view"].every((k) => k in h))
    fail();
  if (
    h.schema === 2 &&
    !["worked", "travelManual", "manualByMonth", "holidayManual"].every((k) =>
      plain(h[k]),
    )
  )
    fail();
  const checked = validateBackup(
    JSON.stringify({
      format: "calendar-kz-local-v1",
      history: { ...legacy, schema: 1 },
    }),
  );
  function fields(raw, clean) {
    if (raw === null || typeof raw !== "object") {
      if (raw !== clean) fail();
      return;
    }
    for (const k of Object.keys(raw)) {
      if (!Object.hasOwn(clean, k)) fail();
      fields(raw[k], clean[k]);
    }
  }
  fields({ ...legacy, schema: 1 }, checked);
  if (
    !checked.schedules.length ||
    !checked.pays.length ||
    !plain(days) ||
    !Number.isSafeInteger(revision) ||
    revision < 0 ||
    revision >= Number.MAX_SAFE_INTEGER - 1 ||
    !(
      [-1, -7].includes(view) ||
      (Number.isInteger(view) && view >= 1 && view <= 12)
    )
  )
    fail();
  for (const [date, v] of Object.entries(days)) {
    if (
      parseISO(date) === null ||
      date < "1991" ||
      !plain(v) ||
      Object.keys(v).length !== (Object.hasOwn(v,"pause")?5:4)+Number(Object.hasOwn(v,"labour"))+Number(Object.hasOwn(v,"dayBasis")) ||
      (Object.hasOwn(v,"labour")&&(!Number.isFinite(v.labour)||v.labour<0||v.labour>24||Math.abs(v.labour*60-Math.round(v.labour*60))>1e-7)) ||
      (Object.hasOwn(v,"dayBasis")&&!["rest","work"].includes(v.dayBasis)) ||
      (Object.hasOwn(v,"pause") && (!Number.isInteger(v.pause)||v.pause<0||v.pause>=1440)) ||
      !Object.hasOwn(categories, v.status) ||
      typeof v.status !== "string" ||
      typeof v.note !== "string" ||
      v.note.length > 1000 ||
      !(v.plan === null || workedHourValid(v.plan)) ||
      (["vacation", "off", "sick", "travel"].includes(v.status) && v.plan > 0)
    )
      fail();
    const schedule=asOf(checked.schedules,date.slice(0,7))?.value;
    if(schedule && date.slice(0,7)>=checked.start && (schedule.pause||Object.hasOwn(v,"pause"))){
      const gross=attendance(parseISO(date),schedule.mode,{...schedule,days,forecast:true});
      if(gross>0)paidPlan(gross,v.pause??(schedule.mode==="shift"?schedule.pause:0));
      else if(v.pause>0)fail();
    }
    const r = v.reminder;
    if (
      r !== null &&
      (!plain(r) ||
        Object.keys(r).length !== 3 ||
        typeof r.label !== "string" ||
        !r.label.trim() ||
        r.label.length > 100 ||
        !["device", "Asia/Almaty"].includes(r.zone) ||
        typeof r.when !== "string" ||
        parseISO(r.when.slice(0, 10)) === null ||
        r.when < "1991" ||
        !/^\d{4}-\d\d-\d\dT([01]\d|2[0-3]):[0-5]\d$/.test(r.when))
    )
      fail();
  }
  return { ...checked, schema: 2, revision, view, days,...(accounts===undefined?{}:{accounts}) };
}
// Article 75(10). Separate from the optional monthly planning comparison.
export const ACCOUNT_FROM="2026-06-08";
export function checkAccounts(rows,start="1991-01"){
  if(!Array.isArray(rows)||rows.length>1500)throw Error("Проверьте список учётных периодов.");
  let last="";
  for(const row of rows){
    if(!plain(row)||("otRest" in row&&typeof row.otRest!=="boolean")||Object.keys(row).filter(k=>k!=="otRest").sort().join()!=="acceptPaid,begin,confirmed,end,norm"||
       typeof row.acceptPaid!=="boolean"||typeof row.confirmed!=="boolean")
      throw Error("Неверный формат учётного периода.");
    const a=parseISO(row.begin),b=parseISO(row.end);
    if(a===null||b===null||row.begin.slice(0,7)<start||b<a)
      throw Error("Проверьте границы учётного периода и начало истории.");
    const d=new Date(a);
    if(b>=Date.UTC(d.getUTCFullYear()+1,d.getUTCMonth(),d.getUTCDate()))
      throw Error("Поддерживается учётный период до одного года включительно.");
    if(last>=row.begin)throw Error("Учётные периоды пересекаются.");
    if(!Number.isFinite(row.norm)||row.norm<0||row.norm>24*((b-a)/MS+1)||
       Math.abs(row.norm*60-Math.round(row.norm*60))>1e-7)
      throw Error("Укажите подтверждённую норму за весь учётный период в часах.");
    last=row.end;
  }
  return rows;
}
export function periodResult(row,month,today,scheduleFor,payFor,paidFacts){
  checkAccounts([row]);
  const {begin,end,norm}=row;
  const result={begin,end,norm,actual:0,excluded:0,qualifying:0,hours:null,extra:0,status:""};
  const stop=status=>({...result,status,cashPending:true,cashDue:null});
  let split=false,special=false;
  if(begin<ACCOUNT_FROM)return stop(end<ACCOUNT_FROM?"До 08.06.2026 новая формула не применяется.":"Период пересекает 08.06.2026. Нужна проверка редакции закона.");
  if(end>="2028")return stop("Период включает прогнозные даты. Дождитесь подтверждённого календаря.");
  const closing=end.slice(0,7);
  const through=month===closing?end:month+"-31";
  let actual=0,excluded=0,missing=0,rate,percent,variable=false,manual=false;
  let last="",c,p,manualFacts=0;
  for(let t=parseISO(begin);t<=parseISO(end);t+=MS){
    const key=iso(t),part=key.slice(0,7);
    if(key>through || key>today)break;
    if(last!==part){
      if(p?.hoursMode==="manual"&&!manualFacts)missing++;
      last=part;c=scheduleFor(part);p=payFor(part);manualFacts=0;
      if(!c||!p)return stop("Нет истории графика или оплаты за "+part+".");
      const current=p.kind==="hour"&&p.rate!=null?
        indexedRate(p.rate,!!p.indexEnabled,p.indexPercent??0,p.indexBase||part,+part.slice(0,4),+part.slice(5)-1).rate:null;
      const pct=p.period?.percent??0;
      if(rate!==undefined&&(rate!==current||percent!==pct))variable=true;
      rate=current;percent=pct;
      manual ||= p.hoursMode==="manual";
    }
    const edit=c.days?.[key],original=classify(t,c.mode,{...c,days:null});
    if(original.kind==="unknown")return stop("Не подтверждён статус дня "+key+".");
    const absence=["sick","vacation","travel"].includes(edit?.status) ||
      (original.travel&&original.travel!=="none"&&(!edit||edit.status==="auto"));
    // A plan or monthly total is never evidence of hours worked.
    let worked=edit?.labour;
    if(worked!=null||(row.acceptPaid&&paidFacts[key]!=null&&!absence))manualFacts++;
    if(worked==null&&absence)worked=0;
    if(worked==null&&row.acceptPaid)worked=paidFacts[key];
    if(worked==null){
      if(classify(t,c.mode,c).kind==="work"||paidFacts[key]>0||edit?.status==="off"&&original.kind==="work")missing++;
      continue;
    }
    const minutes=Math.round(worked*60);
    actual+=minutes;
    const rest=edit?.dayBasis==="rest"||(!edit?.dayBasis&&
      (original.kind==="off"||original.kind==="transfer"||edit?.status==="off"));
    // Matching the planned duration alone does not confirm the payable base.
    if((paidFacts[key]==null ? minutes!==0 || scheduledDailyHours(t,c.mode,c)>0 :
        Math.round(paidFacts[key]*60)!==minutes) || (absence&&minutes>0))split=true;
    const holiday=isHoliday(key);
    if(holiday||rest){
      excluded+=minutes;
      if(minutes>0){
        const day=classify(t,c.mode,c);
        const covered=holiday?p.holidayEnabled:p.restEnabled&&paidFacts[key]!=null&&(day.rest||day.kind!=="work");
        if(!covered||p.compensation!=="pay"||!Number.isFinite(p.multiplier)||p.multiplier<1.5||p.multiplier>10)special=true;
      }
    }
  }
  if(p?.hoursMode==="manual"&&!manualFacts)missing++;
  result.actual=actual/60;result.excluded=excluded/60;result.qualifying=(actual-excluded)/60;
  if(month!==closing||today<=end)return stop("Предварительно. Итог после окончания периода, только в месяце закрытия."+(manual&&missing?" Месячного итога недостаточно, нужна дневная разбивка.":""));
  if(missing)return stop((manual?"Месячного итога недостаточно. ":"")+"Нужна дневная разбивка. Заполните пропуски, для невыхода укажите 0.");
  if(!row.confirmed)return stop("Сверьте табель и подтвердите полноту факта и норму за период.");
  const {hours}=overtime(result.qualifying,norm);
  const warnings=[];
  const restHours=row.otRest&&hours>0?hours:null;
  if(restHours)warnings.push("Ст. 108 · по соглашению минимум час отдыха за каждый сверхурочный час. Денежную часть сверьте отдельно.");
  else if(hours>0&&rate>0&&(!Number.isFinite(percent)||percent<50))
    warnings.push("Ст. 108 · доплата ниже 50 % или не задана. Для повременной оплаты укажите не менее 50 % сверх ставки.");
  if(variable)warnings.push("Менялась ставка или процент. Доплату рассчитайте отдельно.");
  if(!(rate>0))warnings.push("Оклад или неизвестная часовая ставка. Нужна проверка базы оплаты.");
  if(manual||split)warnings.push("Отработанные и оплачиваемые часы требуют сверки по дням. План или месячная сумма их не подтверждают.");
  // extra is a bookable OT component only. A missing total must never be treated as zero.
  const extra=warnings.length?0:overtime(result.qualifying,norm,percent,rate).extra;
  if(special)warnings.push("Ст. 109 · проверьте оплату праздника или личного выходного от 1,5 ставки либо отдельно согласованный отдых.");
  const cashPending=warnings.length>0;
  return {...result,hours,extra,restHours,cashPending,cashDue:cashPending?null:extra,
    status:cashPending?warnings.join(" "):"Закрытие периода · оценка."};
}
export function monthOvertime({rows=[],month,today,scheduleFor,payFor,paidFacts,paid,limit,percent,rate}){
  const relevant=rows.filter(x=>x.begin.slice(0,7)<=month&&month<=x.end.slice(0,7));
  if(!relevant.length)return {...overtime(paid,limit,percent,rate),summed:false,parts:[]};
  const parts=relevant.map(row=>periodResult(row,month,today,scheduleFor,payFor,paidFacts));
  const closed=parts.filter(p=>p.hours!==null);
  // Gross uses the full calendar month. A partial timesheet only verifies its own dates.
  const [y,m]=month.split("-").map(Number);
  const last=iso(Date.UTC(y,m,0));
  const scopeWarning=relevant.length>1
    ?"Несколько учётных периодов за месяц. Сверьте их отдельно. Месячный итог не подтверждён."
    :relevant[0].begin>month+"-01"||relevant[0].end<last
      ?"Часы только за выбранный период. Остальные даты месяца, включая праздники и выходные, не проверены. Месячный итог не подтверждён."
      :"";
  return {summed:true,parts,...(scopeWarning?{scopeWarning}:{}),cashPending:!!scopeWarning||parts.some(r=>r.cashPending),hours:closed.length?closed.reduce((a,p)=>a+Math.round(p.hours*60),0)/60:null,
    extra:relevant.length>1?0:closed.reduce((a,p)=>a+Math.round(p.extra*100),0)/100};
}
