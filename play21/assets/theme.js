// Synchronous, before the stylesheet. Android's resolved configuration wins.
(() => {
  const doc = document.documentElement;
  const media = matchMedia("(prefers-color-scheme: dark)");
  let selection = "system";
  let committed = true;
  function render() {
    const bridge = window.NativeCalendar;
    const night = typeof bridge?.isNight === "function" ? bridge.isNight() : media.matches;
    const theme = selection === "system" ? (night ? "dark" : "light") : selection;
    doc.dataset.theme = theme;
    document.querySelector("meta[name=theme-color]").content =
      theme === "dark" ? "#101c22" : "#eff5f4";
    bridge?.syncMode?.(selection, committed);
  }
  window.calendarTheme = (mode, accent, persist = true) => {
    committed = persist;
    selection = ["light", "dark"].includes(mode) ? mode : "system";
    doc.dataset.accent = accent || "teal";
    render();
  };
  let stored;
  try {
    stored = JSON.parse(localStorage.getItem("calendar-kz-history-v2") ?? localStorage.getItem("calendar-kz-history-v1"));
  } catch {}
  window.calendarTheme(stored?.theme, stored?.accent);
  window.addEventListener("androidtheme", render);
  document.addEventListener("visibilitychange", render);
  media.addEventListener("change", render);
})();
