// Курсы: свежий кэш → API → последний сохранённый курс → курс из config.js
window.Rates = (function () {
  const KEY = "ryota.rates.v1";
  const CODES = ["USD", "UAH", "RUB", "EUR"];
  const valid = d => !!d && Number.isFinite(d.updated) && !!d.rates && CODES.every(c => Number.isFinite(d.rates[c]) && d.rates[c] > 0);

  function saved() {
    try { const d = JSON.parse(localStorage.getItem(KEY)); return valid(d) ? d : null; }
    catch { return null; }
  }

  // Мгновенно доступное значение, чтобы интерфейс не ждал сеть.
  function initial() { return saved() || window.RYOTA.fallbackRates; }

  async function load() {
    const cached = saved();
    if (cached && Date.now() < cached.expires) return { ...cached, stale: false };
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 8000);
    try {
      const res = await fetch(window.RYOTA.ratesUrl, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const j = await res.json();
      const data = {
        updated: j.time_last_update_unix * 1000,
        // API обновляется раз в сутки; не спрашиваем чаще раза в час.
        expires: Math.max(j.time_next_update_unix * 1000 || 0, Date.now() + 3600e3),
        rates: Object.fromEntries(CODES.map(c => [c, j.rates && j.rates[c]]))
      };
      if (j.result !== "success" || !valid(data)) throw new Error("Неожиданный ответ API");
      try { localStorage.setItem(KEY, JSON.stringify(data)); } catch { /* хранилище недоступно */ }
      return { ...data, stale: false };
    } catch (err) {
      console.warn("Курсы не обновлены, используется сохранённый:", err.message);
      return { ...initial(), stale: true };
    } finally { clearTimeout(timer); }
  }

  return { initial, load };
})();
