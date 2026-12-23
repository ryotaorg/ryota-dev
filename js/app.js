(function () {
  const C = window.RYOTA;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const CUR = {
    USD: { sign: "$", digits: 0 },
    UAH: { sign: "₴", digits: 0 },
    RUB: { sign: "₽", digits: 0 },
    EUR: { sign: "€", digits: 2 }
  };

  // Источник истины. Сумма в USD всегда вычисляется из выбора и не зависит от валюты.
  const state = { type: "landing", features: new Set(), pages: 0, currency: "USD" };
  let fx = { ...window.Rates.initial(), stale: false };

  try { const c = localStorage.getItem("ryota.currency"); if (CUR[c]) state.currency = c; } catch { /* нет хранилища */ }

  /* ---------- Язык: по умолчанию английский ---------- */
  const LANGS = {
    en: { label: "EN", name: "English", locale: "en-US" },
    uk: { label: "UA", name: "Українська", locale: "uk-UA" },
    ru: { label: "RU", name: "Русский", locale: "ru-RU" }
  };
  state.lang = "en";
  try { const l = localStorage.getItem("ryota.lang"); if (Object.hasOwn(LANGS, l)) state.lang = l; } catch { /* нет хранилища */ }
  // Ссылка сразу на нужном языке: ?lang=ua или ?lang=ru
  const asked = new URLSearchParams(location.search).get("lang");
  const linked = Object.keys(LANGS).find(l => l === asked || LANGS[l].label.toLowerCase() === asked);
  if (linked) state.lang = linked;
  const L = v => typeof v === "string" ? v : v[state.lang] || v.en;
  const T = (key, x) => L(window.I18N[key]).replace("{x}", () => x);

  const typeOf = () => C.types.find(t => t.id === state.type);
  const included = id => (typeOf().includes || []).includes(id);
  const pagesCfg = C.features.find(f => f.id === "pages");
  function lines() {
    const out = [{ id: state.type, name: L(typeOf().name), usd: typeOf().price }];
    for (const f of C.features) {
      if (f.id === "pages") { if (state.pages) out.push({ id: f.id, name: `${L(f.name)}: ${state.pages}`, usd: f.price * state.pages, count: state.pages }); }
      else if (included(f.id)) out.push({ id: f.id, name: L(f.name), usd: 0, included: true });
      else if (state.features.has(f.id)) out.push({ id: f.id, name: L(f.name), usd: f.price });
    }
    return out;
  }
  const totalUSD = () => lines().reduce((s, l) => s + l.usd, 0);
  const convert = (usd, cur) => Math.round(usd * fx.rates[cur] * 100) / 100;
  function format(n, cur) {
    const { sign, digits } = CUR[cur];
    const s = new Intl.NumberFormat(LANGS[state.lang].locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
    return cur === "USD" || state.lang === "en" ? sign + s : `${s}\u00a0${sign}`;
  }
  const money = (usd, cur = state.currency) => format(convert(usd, cur), cur);

  /* ---------- Разметка из config.js ---------- */
  $$("[data-types]").forEach(box => {
    const name = "type-" + box.dataset.types;
    C.types.forEach((t, i) => {
      const l = document.createElement("label");
      if (box.dataset.types === "hero") l.innerHTML = `<input type="radio" name="${name}" value="${t.id}"><span data-cfg="types.${i}.name"></span>`;
      else {
        l.className = "row";
        l.innerHTML = `<input type="radio" name="${name}" value="${t.id}"><span class="mark"></span><span class="row-text"><b data-cfg="types.${i}.name"></b><small data-cfg="types.${i}.note"></small></span><span class="row-price" data-usd="${t.price}"></span>`;
      }
      box.append(l);
    });
    box.addEventListener("change", e => { state.type = e.target.value; render(); });
  });

  const featureBox = $("[data-features]");
  C.features.forEach((f, i) => {
    const step = f.id === "pages";
    const row = document.createElement(step ? "div" : "label");
    row.className = "row" + (step ? " row-step" : "");
    const text = `<span class="row-text"><b data-cfg="features.${i}.name"></b><small data-cfg="features.${i}.note"></small></span><span class="row-price" data-usd="${f.price}" data-plus></span>`;
    row.innerHTML = step
      ? text + `<span class="stepper" role="group" data-cfg-aria="features.${i}.name"><button type="button" data-step="-1" data-i18n-aria="page.remove">−</button><output aria-live="polite">0</output><button type="button" data-step="1" data-i18n-aria="page.add">+</button></span>`
      : `<input type="checkbox" value="${f.id}"><span class="mark"></span>` + text;
    featureBox.append(row);
  });
  featureBox.addEventListener("change", e => {
    state.features[e.target.checked ? "add" : "delete"](e.target.value);
    render();
  });
  featureBox.addEventListener("click", e => {
    const b = e.target.closest("[data-step]");
    if (!b) return;
    state.pages = Math.max(0, Math.min(pagesCfg.max, state.pages + Number(b.dataset.step)));
    render();
  });

  $$("[data-currency]").forEach(s => {
    s.innerHTML = Object.keys(CUR).map(c => `<option>${c}</option>`).join("");
    s.addEventListener("change", () => {
      state.currency = s.value;
      try { localStorage.setItem("ryota.currency", s.value); } catch { /* нет хранилища */ }
      render();
    });
  });
  $$("[data-model]").forEach(s => s.append($("#model-template").content.cloneNode(true)));
  $("[data-contacts]").append(...C.contacts.flatMap(c => {
    const a = document.createElement("a");
    a.href = c.url; a.textContent = c.label; a.target = "_blank"; a.rel = "noopener";
    return [a, " "];
  }));

  /* ---------- Анимированная цена (пружина без перелёта) ---------- */
  const price = { x: 0, v: 0, to: 0, raf: 0, last: 0 };
  const priceEls = $$("[data-price]");
  function drawPrice() {
    const html = [...format(price.x, state.currency)]
      .map(ch => /\s/.test(ch) ? '<span class="s">&nbsp;</span>' : /[\d$₴₽€]/.test(ch) ? `<span class="d">${ch}</span>` : `<span>${ch}</span>`).join("");
    priceEls.forEach(el => { el.innerHTML = html; });
  }
  function tick(now) {
    let dt = Math.min((now - price.last) / 1000, 0.05);
    price.last = now;
    const h = 1 / 240, k = 90, d = 2 * Math.sqrt(k);
    for (; dt > 0; dt -= h) { price.v += ((price.to - price.x) * k - price.v * d) * h; price.x += price.v * h; }
    if (Math.abs(price.to - price.x) < 0.005 && Math.abs(price.v) < 0.5) { price.x = price.to; price.v = 0; price.raf = 0; }
    else price.raf = requestAnimationFrame(tick);
    drawPrice();
  }
  function setPrice(n) {
    price.to = n;
    const len = Math.max(4, format(n, state.currency).length);
    priceEls.forEach(el => el.style.setProperty("--len", len));
    if (reduced.matches) { price.x = n; price.v = 0; drawPrice(); }
    else if (!price.raf) { price.last = performance.now(); price.raf = requestAnimationFrame(tick); }
  }

  /* ---------- Отрисовка ---------- */
  const setText = (sel, text) => $$(sel).forEach(el => { el.textContent = text; });
  function render() {
    const usd = totalUSD(), cur = state.currency, shown = money(usd);
    setPrice(convert(usd, cur));
    setText("[data-price-live]", T("live", shown));
    setText("[data-approx]", cur === "USD" ? T("approx", money(usd, "UAH")) : T("base", `${format(usd, "USD")} USD`));
    setText("[data-final]", `${L(typeOf().name)}: ${shown}` + (cur === "USD" ? "" : ` (${format(usd, "USD")} USD)`));
    const date = new Date(fx.updated).toLocaleDateString(LANGS[state.lang].locale, { day: "numeric", month: "long", year: "numeric" });
    setText("[data-rate]", T(fx.stale ? "rate.stale" : "rate", date));

    $$("[data-types] input").forEach(i => { i.checked = i.value === state.type; });
    $$("input", featureBox).forEach(i => { i.disabled = included(i.value); i.checked = i.disabled || state.features.has(i.value); });
    $$("[data-currency]").forEach(s => { s.value = cur; });
    $$("[data-usd]").forEach(el => { el.textContent = ("plus" in el.dataset ? "+" : "") + money(Number(el.dataset.usd)); });
    $$("input:disabled", featureBox).forEach(i => { $(".row-price", i.closest(".row")).textContent = T("included"); });
    $("output", featureBox).textContent = state.pages;
    $('[data-step="-1"]').disabled = state.pages === 0;
    $('[data-step="1"]').disabled = state.pages === pagesCfg.max;

    $("[data-bill]").innerHTML = lines().map(l => `<li><span>${l.name}</span><span>${l.included ? T("included") : money(l.usd)}</span></li>`).join("");
    $$(".model").forEach(m => {
      m.dataset.type = state.type;
      m.dataset.pages = Math.min(3, state.pages);
      C.features.forEach(f => m.classList.toggle("has-" + f.id, included(f.id) || state.features.has(f.id)));
    });
  }

  /* ---------- Переключатель языка ---------- */
  const menu = $("[data-lang-menu]"), toggle = $(".lang-toggle"), list = $("[data-lang-list]");
  const cfgText = path => L(path.split(".").reduce((o, k) => o[k], C));
  function applyLang() {
    document.documentElement.lang = state.lang;
    // У магнитных кнопок текст лежит во внутреннем слое, фон трогать нельзя.
    $$("[data-i18n]").forEach(el => { (el.querySelector(":scope > .btn-label") || el).textContent = T(el.dataset.i18n); });
    $$("[data-i18n-aria]").forEach(el => el.setAttribute("aria-label", T(el.dataset.i18nAria)));
    $$("[data-cfg]").forEach(el => { el.textContent = cfgText(el.dataset.cfg); });
    $$("[data-cfg-aria]").forEach(el => el.setAttribute("aria-label", cfgText(el.dataset.cfgAria)));
    $$("a[data-site]").forEach(a => { a.href = `${a.dataset.site}?lang=${LANGS[state.lang].label.toLowerCase()}`; });
    $('meta[name="description"]').content = T("description");
    $("[data-lang-current]").textContent = LANGS[state.lang].label;
    toggle.setAttribute("aria-label", `${LANGS[state.lang].label}, ${T("language")}: ${LANGS[state.lang].name}`);
    list.replaceChildren(...Object.keys(LANGS).filter(l => l !== state.lang).map(l => {
      const b = document.createElement("button");
      b.type = "button"; b.lang = l; b.textContent = LANGS[l].label;
      b.setAttribute("aria-label", `${LANGS[l].label}, ${LANGS[l].name}`);
      b.addEventListener("click", () => {
        state.lang = l;
        try { localStorage.setItem("ryota.lang", l); } catch { /* нет хранилища */ }
        // Иначе старый ?lang= вернёт прежний язык после обновления страницы.
        const url = new URL(location.href);
        if (url.searchParams.has("lang")) { url.searchParams.delete("lang"); history.replaceState(null, "", url); }
        applyLang(); render(); openMenu(false); toggle.focus();
      });
      return b;
    }));
  }
  function openMenu(on) { menu.classList.toggle("open", on); toggle.setAttribute("aria-expanded", on); }
  toggle.addEventListener("click", () => openMenu(!menu.classList.contains("open")));
  document.addEventListener("pointerdown", e => { if (!menu.contains(e.target)) openMenu(false); });
  menu.addEventListener("focusout", e => { if (e.relatedTarget && !menu.contains(e.relatedTarget)) openMenu(false); });
  menu.addEventListener("keydown", e => { if (e.key === "Escape") { openMenu(false); toggle.focus(); } });

  /* ---------- Подробный калькулятор ---------- */
  const calc = $("#calc"), opener = $("[data-open-calc]");
  function openCalc() {
    calc.inert = false;
    calc.classList.add("open");
    opener.setAttribute("aria-expanded", "true");
    setTimeout(() => calc.classList.add("settled"), 750);
    $("#calc-title").focus({ preventScroll: true });
    calc.scrollIntoView({ behavior: reduced.matches ? "auto" : "smooth", block: "start" });
  }
  opener.addEventListener("click", openCalc);
  $$("[data-use]").forEach(b => b.addEventListener("click", () => {
    state.type = b.dataset.use;
    state.features = new Set((b.dataset.useFeatures || "").split(",").filter(Boolean));
    state.pages = 0;
    render();
    openCalc();
  }));

  /* ---------- Наклон модели за курсором ---------- */
  if (matchMedia("(hover: hover)").matches) addEventListener("pointermove", e => {
    if (reduced.matches) return;
    const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
    $$(".rig").forEach(r => { r.style.setProperty("--ry", -24 + x * 20 + "deg"); r.style.setProperty("--rx", 12 - y * 12 + "deg"); });
  }, { passive: true });

  /* ---------- Заявка ---------- */
  const dialog = $(".order"), form = $("[data-form]"), done = $("[data-done]"), error = $("[data-form-error]");
  let order = null;
  function snapshot() {
    const usd = totalUSD();
    return {
      language: LANGS[state.lang].label,
      siteType: { id: state.type, name: L(typeOf().name) },
      features: lines().slice(1).map(({ id, name, usd, count, included }) => ({ id, name, priceUSD: usd, ...(count ? { count } : {}), ...(included ? { included } : {}) })),
      totalUSD: usd,
      currency: state.currency,
      displayedAmount: convert(usd, state.currency),
      displayedText: money(usd),
      rate: fx.rates[state.currency],
      rateUpdatedAt: new Date(fx.updated).toISOString()
    };
  }
  $$("[data-order]").forEach(b => b.addEventListener("click", () => {
    order = snapshot();   // сумма фиксируется в момент нажатия
    form.hidden = false; done.hidden = true; error.textContent = "";
    $("[data-order-price]").textContent = order.displayedText;
    $("[data-order-usd]").textContent = order.currency === "USD" ? "USD" : `${format(order.totalUSD, "USD")} USD`;
    $("[data-order-list]").innerHTML = [order.siteType, ...order.features].map(x => `<li>${x.name}</li>`).join("");
    dialog.showModal();
  }));
  $("[data-close]").addEventListener("click", () => dialog.close());
  dialog.addEventListener("pointerdown", e => {
    const r = dialog.getBoundingClientRect();
    if (e.target === dialog && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) dialog.close();
  });

  const asText = o => [
    T("msg.title"),
    T("msg.type", o.siteType.name),
    T("msg.features", o.features.map(f => f.name).join(", ") || T("msg.none")),
    T("live", `${format(o.totalUSD, "USD")} USD`),
    ...(o.currency === "USD" ? [] : [T("msg.shown", `${o.displayedText} (${o.currency})`)]),
    T("msg.name", o.name), T("msg.contact", o.contact),
    ...(o.comment ? [T("msg.comment", o.comment)] : [])
  ].join("\n");

  const tgName = () => String(C.telegram || "").trim().replace(/^(https?:\/\/)?t\.me\//, "").replace(/^@/, "");
  const tgLink = o => `https://t.me/${encodeURIComponent(tgName())}?text=${encodeURIComponent(asText(o))}`;

  function finish(sent, payload) {
    const chat = !sent && !!tgName();
    $("[data-tg]").hidden = !chat;
    if (chat) $("[data-tg]").href = tgLink(payload);
    form.hidden = true; done.hidden = false;
    $("[data-done-title]").textContent = T(sent ? "done.sent" : chat ? "done.chat" : "done.ready");
    $("[data-done-text]").textContent = T(sent ? "done.sentText" : chat ? "done.chatText" : "done.readyText");
    $("[data-done-copy]").textContent = asText(payload);
    $("[data-copy] .btn-label").textContent = T("copy");
    $("[data-done-title]").focus();
  }
  form.addEventListener("submit", async e => {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(form));
    const payload = { ...order, name: f.name.trim(), contact: f.contact.trim(), comment: f.comment.trim() };
    if (!payload.name || !payload.contact) { error.textContent = T("form.required"); return; }
    error.textContent = "";
    if (!C.orderEndpoint) { if (tgName()) window.open(tgLink(payload), "_blank", "noopener"); finish(false, payload); return; }
    const btn = $("[type=submit]", form);
    btn.disabled = true;
    try {
      const res = await fetch(C.orderEndpoint, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) throw new Error("HTTP " + res.status);
      form.reset();
      finish(true, payload);
    } catch (err) {
      console.error(err);
      error.textContent = T("form.failed");
    } finally { btn.disabled = false; }
  });
  $("[data-copy]").addEventListener("click", async () => {
    const pre = $("[data-done-copy]"), label = $("[data-copy] .btn-label");
    try { await navigator.clipboard.writeText(pre.textContent); label.textContent = T("copied"); }
    catch { getSelection().selectAllChildren(pre); label.textContent = T("selected"); }
  });

  applyLang();
  render();
  window.Rates.load().then(d => { fx = d; render(); });
})();
