/* SmartOrder — asosiy ilova mantigʻi
 * Tuzilma: holat (state) → saqlash (Store) → yordamchilar → sahifalar → render. */
"use strict";

/* ───────────────────────── Holat va saqlash ───────────────────────── */
const Store = {
  prefix: "so2.",
  get(key, fallback) {
    try {
      const raw = localStorage.getItem(this.prefix + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch (e) { return fallback; }
  },
  set(key, value) {
    try { localStorage.setItem(this.prefix + key, JSON.stringify(value)); } catch (e) { /* xotira toʻla yoki taqiqlangan */ }
  },
  remove(key) {
    try { localStorage.removeItem(this.prefix + key); } catch (e) { /* — */ }
  }
};

const PAGES = ["dashboard", "menu", "cart", "tracking", "restaurant", "courier", "admin", "dfd"];
const STATUSES = ["new", "cooking", "delivering", "done", "cancelled"];
const ACTIVE = ["new", "cooking", "delivering"];
const NEXT = { new: "cooking", cooking: "delivering", delivering: "done" };

const state = {
  page: "dashboard",
  lang: "uz",
  theme: "dark",
  cart: {},
  orders: [],
  category: "all",
  search: "",
  sort: "popular",
  draft: { name: "", phone: "", address: "", lat: null, lng: null, payment: "cash", note: "" },
  errors: {},
  trackId: null,
  restFilter: "active",
  dfdLevel: "context",
  dfdAnim: false,
  lastRemoved: null
};

function loadState() {
  state.cart = Store.get("cart", {});
  state.orders = Store.get("orders", null);
  state.draft = Object.assign(state.draft, Store.get("draft", {}));
  if (!Array.isArray(state.orders) || Store.get("version", 0) !== CONFIG.storageVersion) {
    state.orders = buildSeedOrders();
    Store.set("version", CONFIG.storageVersion);
    saveOrders();
  }
}
function saveCart() { Store.set("cart", state.cart); updateCartBadge(); }
function saveOrders() { Store.set("orders", state.orders); }
function saveDraft() {
  // Ism va telefon keyingi buyurtma uchun eslab qolinadi (qulaylik), izoh esa yoʻq
  const { name, phone, address, lat, lng, payment } = state.draft;
  Store.set("draft", { name, phone, address, lat, lng, payment });
}

/* ───────────────────────── Yordamchilar ───────────────────────── */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const fmt = () => FORMATS[state.lang] || FORMATS.uz;
const pad = (n) => String(n).padStart(2, "0");
function num(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, fmt().group);
}
function money(n) {
  return num(n) + "\u00a0" + t("common.currency");
}
function fmtTime(ms) {
  const d = new Date(ms);
  return pad(d.getHours()) + ":" + pad(d.getMinutes());
}
function fmtDateTime(ms) {
  const d = new Date(ms);
  const date = state.lang === "en" ? `${fmt().months[d.getMonth()]} ${d.getDate()}` : `${d.getDate()}-${fmt().months[d.getMonth()]}`;
  return `${date}, ${fmtTime(ms)}`;
}
function fmtAgo(ms) {
  const f = fmt();
  const mins = Math.max(0, Math.round((Date.now() - ms) / 60000));
  if (mins < 1) return f.now;
  if (mins < 60) return f.min.replace("{n}", mins);
  if (mins < 60 * 24) return f.hour.replace("{n}", Math.round(mins / 60));
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const days = Math.ceil((start.getTime() - ms) / 864e5);
  return days <= 1 ? f.yesterday : f.day.replace("{n}", days);
}
const weekday = (d) => fmt().days[d.getDay()];
const foodById = (id) => FOODS.find((f) => f.id === Number(id));
const foodName = (f) => (f ? f.name[state.lang] || f.name.uz : "—");
const foodDesc = (f) => (f ? f.desc[state.lang] || f.desc.uz : "");
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

const ICONS = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
  menu: '<path d="M5 3v7a3 3 0 0 0 6 0V3M8 3v18M19 3c-2.2 1.6-3.5 4.6-3.5 8H19v10"/>',
  cart: '<path d="M3 4h2l2.3 11.2a1 1 0 0 0 1 .8h9.4a1 1 0 0 0 1-.8L20.5 8H6"/><circle cx="9" cy="20" r="1.4"/><circle cx="17.5" cy="20" r="1.4"/>',
  tracking: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  restaurant: '<path d="M6 14V20h12v-6M6 17h12M7 14a4 4 0 0 1-.6-7.9A5.5 5.5 0 0 1 17.6 6 4 4 0 0 1 17 14z"/>',
  courier: '<path d="M2 6h12v10H2zM14 9h4.5l3.5 3.5V16h-8"/><circle cx="6.5" cy="18" r="2"/><circle cx="17.5" cy="18" r="2"/>',
  admin: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  dfd: '<rect x="2.5" y="3" width="7" height="6" rx="1"/><rect x="14.5" y="15" width="7" height="6" rx="3"/><path d="M9.5 6H15a2 2 0 0 1 2 2v7"/><path d="M14.5 12.5L17 15l2.5-2.5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  trash: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  locate: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/>',
  phone: '<path d="M5 3h4l2 5-2.5 1.5a11 11 0 0 0 6 6L16 13l5 2v4a2 2 0 0 1-2 2A17 17 0 0 1 3 5a2 2 0 0 1 2-2z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  bars: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  print: '<path d="M7 9V3h10v6M7 17H4v-7h16v7h-3M7 14h10v7H7z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="2"/>',
  refresh: '<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  shield: '<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',
  alert: '<path d="M12 3l10 18H2z"/><path d="M12 10v5M12 18h.01"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
};
function icon(name, cls = "") {
  return `<svg class="i ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name] || ""}</svg>`;
}

/* ───────────────────────── Buyurtma mantigʻi ───────────────────────── */
function quote(lat, lng) {
  if (lat == null || lng == null) return null;
  const km = GeoKit.distanceKm(CONFIG.restaurant, { lat, lng });
  const extra = Math.max(0, Math.ceil(km - CONFIG.freeKm)) * CONFIG.perKm;
  const fee = Math.min(CONFIG.maxDelivery, CONFIG.baseDelivery + extra);
  const rideMin = Math.max(5, Math.ceil(km * CONFIG.minutesPerKm) + 4);
  return { km, fee, rideMin, inZone: km <= CONFIG.maxDistanceKm };
}
function cookMinutes(items) {
  return Math.max(5, ...items.map((i) => (foodById(i.id) || { cook: 10 }).cook)) + 5;
}

function makeOrder(o) {
  const items = o.items;
  const subtotal = items.reduce((s, i) => s + i.price * i.q, 0);
  const q = quote(o.lat, o.lng) || { km: 0, fee: CONFIG.baseDelivery, rideMin: 15, inZone: true };
  const cook = cookMinutes(items);
  const order = {
    id: o.id, name: o.name, phone: o.phone, address: o.address, lat: o.lat, lng: o.lng,
    items, subtotal, delivery: q.fee, total: subtotal + q.fee, km: Math.round(q.km * 10) / 10,
    cookMin: cook, rideMin: q.rideMin, payment: o.payment || "cash", note: o.note || "",
    createdAt: o.createdAt, status: "new", history: [{ s: "new", at: o.createdAt }]
  };
  if (o.seed && o.status !== "new") {
    const M = 60000;
    const seq = o.status === "cancelled" ? ["cancelled"] : STATUSES.slice(1, STATUSES.indexOf(o.status) + 1);
    let at = o.createdAt;
    seq.forEach((s) => {
      if (s === "cooking" || s === "cancelled") at += 2 * M;
      if (s === "delivering") at = o.status === "delivering" ? Date.now() - 20 * 1000 : at + cook * M;
      if (s === "done") at += q.rideMin * M;
      order.history.push({ s, at });
    });
    order.status = o.status;
  }
  return order;
}

const statusAt = (o, s) => (o.history.slice().reverse().find((h) => h.s === s) || {}).at;

function setStatus(id, s) {
  const o = state.orders.find((x) => x.id === id);
  if (!o || o.status === s) return;
  o.status = s;
  o.history.push({ s, at: Date.now() });
  saveOrders();
  toast(t("rest.updated", { id: o.id, status: t("status." + s) }), { type: s === "cancelled" ? "error" : "success" });
  render();
}

function courierProgress(o) {
  if (o.status !== "delivering") return o.status === "done" ? 1 : 0;
  return clamp((Date.now() - statusAt(o, "delivering")) / CONFIG.demoRideMs, 0, 1);
}

function cartRows() {
  return Object.entries(state.cart)
    .map(([id, q]) => ({ food: foodById(id), q: Number(q) }))
    .filter((r) => r.food && r.q > 0);
}
const cartCount = () => cartRows().reduce((s, r) => s + r.q, 0);
const cartSubtotal = () => cartRows().reduce((s, r) => s + r.food.price * r.q, 0);

function addToCart(id, silent) {
  state.cart[id] = (state.cart[id] || 0) + 1;
  saveCart();
  if (!silent) toast(t("toast.added", { name: foodName(foodById(id)) }), { type: "success", timeout: 2200 });
}
function setQty(id, q) {
  const f = foodById(id);
  if (q <= 0) {
    state.lastRemoved = { id, q: state.cart[id] };
    delete state.cart[id];
    saveCart();
    toast(t("toast.removed", { name: foodName(f) }), {
      action: {
        label: t("common.undo"),
        fn: () => { const r = state.lastRemoved; if (r) { state.cart[r.id] = r.q; saveCart(); render(); } }
      }
    });
  } else {
    state.cart[id] = q;
    saveCart();
  }
}

/* ───────────────────────── Bildirishnoma va dialog ───────────────────────── */
function toast(message, opts = {}) {
  const host = $("#toasts");
  const el = document.createElement("div");
  el.className = "toast toast-" + (opts.type || "info");
  el.setAttribute("role", opts.type === "error" ? "alert" : "status");
  const ic = opts.type === "error" ? "alert" : opts.type === "success" ? "check" : "bag";
  el.innerHTML = `${icon(ic)}<span>${esc(message)}</span>`;
  if (opts.action) {
    const b = document.createElement("button");
    b.className = "toast-action";
    b.textContent = opts.action.label;
    b.onclick = () => { opts.action.fn(); el.remove(); };
    el.appendChild(b);
  }
  const close = document.createElement("button");
  close.className = "toast-close";
  close.setAttribute("aria-label", t("common.close"));
  close.innerHTML = icon("x");
  close.onclick = () => el.remove();
  el.appendChild(close);
  host.appendChild(el);
  while (host.children.length > 3) host.firstElementChild.remove();
  setTimeout(() => { el.classList.add("leaving"); setTimeout(() => el.remove(), 300); }, opts.timeout || (opts.action ? 6000 : 3200));
}

function confirmDialog({ title, text, confirmLabel, danger }) {
  return new Promise((resolve) => {
    const dlg = $("#dialog");
    dlg.innerHTML = `
      <form method="dialog" class="dialog-body">
        <div class="dialog-icon ${danger ? "danger" : ""}">${icon(danger ? "alert" : "check")}</div>
        <h2 id="dlgTitle">${esc(title)}</h2>
        <p>${esc(text)}</p>
        <div class="dialog-actions">
          <button value="cancel" class="btn ghost" autofocus>${esc(t("common.cancel"))}</button>
          <button value="ok" class="btn ${danger ? "danger" : ""}">${esc(confirmLabel || t("common.confirm"))}</button>
        </div>
      </form>`;
    dlg.setAttribute("aria-labelledby", "dlgTitle");
    dlg.onclose = () => resolve(dlg.returnValue === "ok");
    dlg.returnValue = "";
    dlg.showModal();
  });
}

/* ───────────────────────── Umumiy UI qismlari ───────────────────────── */
function pageHead(eyebrow, title, desc, actions = "") {
  return `<header class="page-head">
    <div><p class="eyebrow">${esc(eyebrow)}</p><h1 tabindex="-1" id="pageTitle">${esc(title)}</h1><p class="lead">${esc(desc)}</p></div>
    ${actions ? `<div class="page-actions">${actions}</div>` : ""}
  </header>`;
}
function statCard(label, value, hint, ic, tone = "") {
  return `<div class="card stat ${tone}"><div class="stat-icon">${icon(ic)}</div><div><p class="stat-label">${esc(label)}</p><p class="stat-value">${value}</p><p class="stat-hint">${esc(hint)}</p></div></div>`;
}
function pill(status) {
  return `<span class="pill s-${status}"><i></i>${esc(t("status." + status))}</span>`;
}
function emptyState(ic, title, text, action = "") {
  return `<div class="empty"><div class="empty-icon">${icon(ic)}</div><h3>${esc(title)}</h3><p>${esc(text)}</p>${action}</div>`;
}
function itemsText(o) {
  return o.items.map((i) => `${foodName(foodById(i.id))} ×${i.q}`).join(", ");
}

function weekChart() {
  const days = [];
  const start = new Date(); start.setHours(0, 0, 0, 0);
  for (let i = 6; i >= 0; i--) {
    const d = new Date(start); d.setDate(d.getDate() - i);
    const from = d.getTime(), to = from + 864e5;
    const n = state.orders.filter((o) => o.createdAt >= from && o.createdAt < to && o.status !== "cancelled").length;
    days.push({ d, n, today: i === 0 });
  }
  const max = Math.max(1, ...days.map((x) => x.n));
  return `<div class="bar-chart" role="img" aria-label="${esc(t("dash.weekHint"))}: ${days.map((x) => weekday(x.d) + " " + x.n).join(", ")}">
    ${days.map((x) => `<div class="bar-col ${x.today ? "today" : ""}"><span class="bar-val">${x.n}</span><div class="bar-track"><div class="bar" style="height:${Math.max(4, (x.n / max) * 100)}%"></div></div><span class="bar-day">${esc(weekday(x.d))}</span></div>`).join("")}
  </div>`;
}

function orderList(orders, limit) {
  const list = limit ? orders.slice(0, limit) : orders;
  if (!list.length) return emptyState("bag", t("empty.orders"), "");
  return `<ul class="order-list">${list.map((o) => `
    <li><button class="order-row" data-track="${esc(o.id)}">
      <span class="thumb">${(foodById(o.items[0]?.id) || {}).emoji || "🍽️"}</span>
      <span class="order-main"><b>${esc(o.id)} · ${esc(o.name)}</b><small>${esc(fmtAgo(o.createdAt))} · ${esc(itemsText(o))}</small></span>
      <span class="order-side">${pill(o.status)}<b>${money(o.total)}</b></span>
    </button></li>`).join("")}</ul>`;
}

/* ───────────────────────── Sahifalar ───────────────────────── */
const Pages = {};

Pages.dashboard = {
  view() {
    const os = state.orders;
    const active = os.filter((o) => ACTIVE.includes(o.status));
    const done = os.filter((o) => o.status === "done");
    const revenue = done.reduce((s, o) => s + o.total, 0);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const todayCount = os.filter((o) => o.createdAt >= today.getTime()).length;
    const steps = [["new", "bag"], ["cooking", "restaurant"], ["delivering", "courier"], ["done", "check"]];
    return `${pageHead(t("dash.eyebrow"), t("dash.title"), t("dash.desc"), `<a class="btn orange" href="#/menu">${icon("plus")}${esc(t("dash.cta"))}</a>`)}
      <section class="grid stats" aria-label="${esc(t("stat.total"))}">
        ${statCard(t("stat.total"), os.length, t("stat.today", { n: todayCount }), "bag")}
        ${statCard(t("stat.active"), active.length, t("stat.activeHint"), "clock", "tone-blue")}
        ${statCard(t("stat.done"), done.length, t("stat.doneHint"), "check", "tone-green")}
        ${statCard(t("stat.revenue"), money(revenue), t("stat.revenueHint"), "admin", "tone-orange")}
      </section>
      <div class="grid two">
        <section class="card">
          <div class="card-head"><h2>${esc(t("dash.recent"))}</h2><a class="link" href="#/restaurant">${esc(t("dash.viewAll"))} ${icon("arrow")}</a></div>
          ${orderList(os, 5)}
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t("dash.flow"))}</h2><span class="pill s-live"><i></i>${esc(t("common.live"))}</span></div>
          <p class="muted">${esc(t("dash.flowHint"))}</p>
          <ol class="journey">
            ${steps.map(([s, ic]) => `<li class="journey-step s-${s}"><span class="journey-icon">${icon(ic)}</span><span>${esc(t("status." + s))}</span><b>${os.filter((o) => o.status === s).length}</b></li>`).join("")}
          </ol>
          <a class="btn ghost block" href="#/dfd">${icon("dfd")}${esc(t("dash.openDfd"))}</a>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h2>${esc(t("dash.week"))}</h2><span class="muted">${esc(t("dash.weekHint"))}</span></div>
        ${weekChart()}
      </section>`;
  }
};

Pages.menu = {
  view() {
    const q = state.search.trim().toLowerCase();
    let list = FOODS.filter((f) => state.category === "all" || f.cat === state.category);
    if (q) list = list.filter((f) => [f.name.uz, f.name.ru, f.name.en, f.desc[state.lang], t("cat." + f.cat)].join(" ").toLowerCase().includes(q));
    const sorters = {
      popular: (a, b) => b.orders - a.orders,
      priceAsc: (a, b) => a.price - b.price,
      priceDesc: (a, b) => b.price - a.price,
      fast: (a, b) => a.cook - b.cook
    };
    list.sort(sorters[state.sort] || sorters.popular);
    const cats = ["all", ...CATEGORIES];
    const count = cartCount();
    return `${pageHead(t("menu.eyebrow"), t("menu.title"), t("menu.desc"))}
      <div class="toolbar">
        <div class="chips" role="group" aria-label="${esc(t("menu.eyebrow"))}">
          ${cats.map((c) => `<button class="chip ${state.category === c ? "active" : ""}" aria-pressed="${state.category === c}" data-cat="${c}">${esc(c === "all" ? t("common.all") : t("cat." + c))}</button>`).join("")}
        </div>
        <label class="select-wrap"><span class="sr-only">${esc(t("menu.sort"))}</span>
          <select id="sortSel" class="select">${["popular", "priceAsc", "priceDesc", "fast"].map((s) => `<option value="${s}" ${state.sort === s ? "selected" : ""}>${esc(t("sort." + s))}</option>`).join("")}</select>
        </label>
      </div>
      <p class="muted result-count" aria-live="polite">${esc(t("menu.found", { n: list.length }))}</p>
      ${list.length ? `<div class="grid foods">${list.map(foodCard).join("")}</div>`
        : emptyState("search", t("menu.empty"), t("menu.emptyHint"), `<button class="btn ghost" data-clear-filter>${esc(t("menu.clear"))}</button>`)}
      ${count ? `<div class="cart-bar" role="region" aria-label="${esc(t("nav.cart"))}"><span>${icon("cart")}${esc(t("menu.cartBar", { n: count, sum: money(cartSubtotal()) }))}</span><a class="btn orange" href="#/cart">${esc(t("menu.toCart"))}${icon("arrow")}</a></div>` : ""}`;
  }
};

function foodCard(f) {
  const q = state.cart[f.id] || 0;
  const control = q
    ? `<div class="stepper" role="group" aria-label="${esc(foodName(f))}">
        <button data-qty="${f.id}" data-delta="-1" aria-label="${esc(t("cart.decrease"))}">${icon("minus")}</button>
        <b aria-live="polite">${q}</b>
        <button data-qty="${f.id}" data-delta="1" aria-label="${esc(t("cart.increase"))}">${icon("plus")}</button>
      </div>`
    : `<button class="btn small" data-add="${f.id}">${icon("plus")}${esc(t("menu.add"))}</button>`;
  return `<article class="card food">
    <div class="food-art" aria-hidden="true"><span>${f.emoji}</span></div>
    <div class="food-body">
      <p class="food-meta"><span class="rating">${icon("star")}${f.rating.toFixed(1)}</span><span>${icon("clock")}${f.cook} ${esc(t("common.min"))}</span><span>${esc(t("cat." + f.cat))}</span></p>
      <h3>${esc(foodName(f))}</h3>
      <p class="muted">${esc(foodDesc(f))}</p>
      <div class="food-foot"><span class="price">${money(f.price)}</span>${control}</div>
    </div>
  </article>`;
}

/* Savatcha va rasmiylashtirish */
Pages.cart = {
  view() {
    const rows = cartRows();
    if (!rows.length) {
      return `${pageHead(t("cart.eyebrow"), t("cart.title"), t("cart.desc"))}
        <section class="card">${emptyState("cart", t("cart.empty"), t("cart.emptyHint"), `<a class="btn orange" href="#/menu">${esc(t("cart.browse"))}${icon("arrow")}</a>`)}</section>`;
    }
    const d = state.draft, e = state.errors;
    const field = (id, label, input, hint = "") => `
      <div class="field ${e[id] ? "invalid" : ""}">
        <label for="f-${id}">${esc(label)}</label>${input}
        ${e[id] ? `<p class="field-error" id="err-${id}">${icon("alert")}${esc(e[id])}</p>` : hint}
      </div>`;
    const aria = (id) => (e[id] ? `aria-invalid="true" aria-describedby="err-${id}"` : "");
    return `${pageHead(t("cart.eyebrow"), t("cart.title"), t("cart.desc"))}
      <ol class="stepbar" aria-label="${esc(t("cart.title"))}">
        <li class="done"><span>${icon("check")}</span>${esc(t("cart.step1"))}</li>
        <li class="current" aria-current="step"><span>2</span>${esc(t("cart.step2"))}</li>
        <li><span>3</span>${esc(t("cart.step3"))}</li>
      </ol>
      <form id="checkout" class="checkout" novalidate>
        <div class="checkout-main">
          <section class="card">
            <div class="card-head"><h2>${esc(t("cart.items"))}</h2><a class="link" href="#/menu">${icon("plus")}${esc(t("cart.more"))}</a></div>
            <ul class="cart-items" id="cartItems">${cartItemsHTML()}</ul>
          </section>
          <section class="card">
            <div class="card-head"><h2>${esc(t("cart.contact"))}</h2></div>
            <div class="form-grid">
              ${field("name", t("cart.name"), `<input class="input" id="f-name" name="name" autocomplete="name" placeholder="${esc(t("cart.namePh"))}" value="${esc(d.name)}" ${aria("name")}>`)}
              ${field("phone", t("cart.phone"), `<input class="input" id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+998 90 123 45 67" value="${esc(d.phone)}" ${aria("phone")}>`)}
            </div>
            ${field("address", t("cart.address"), `<input class="input" id="f-address" name="address" autocomplete="street-address" placeholder="${esc(t("cart.addressPh"))}" value="${esc(d.address)}" ${aria("address")}>`)}
            <div class="field ${e.location ? "invalid" : ""}">
              <div class="label-row"><span class="label">${esc(t("cart.location"))}</span>
                <button type="button" class="btn ghost small" id="locateBtn">${icon("locate")}<span>${esc(t("cart.locate"))}</span></button></div>
              <div class="map map-pick" id="pickMap" aria-label="${esc(t("cart.location"))}"></div>
              ${e.location ? `<p class="field-error">${icon("alert")}${esc(e.location)}</p>` : `<p class="hint">${esc(t("cart.mapHint"))}</p>`}
            </div>
            <fieldset class="field">
              <legend class="label">${esc(t("cart.payment"))}</legend>
              <div class="segmented">
                ${["cash", "card"].map((p) => `<label><input type="radio" name="payment" value="${p}" ${d.payment === p ? "checked" : ""}><span>${esc(t("pay." + p))}</span></label>`).join("")}
              </div>
            </fieldset>
            ${field("note", t("cart.note"), `<textarea class="input" id="f-note" name="note" rows="2" maxlength="200" placeholder="${esc(t("cart.notePh"))}">${esc(d.note)}</textarea>`)}
          </section>
        </div>
        <aside class="card summary" id="summary" aria-live="polite">${summaryHTML()}</aside>
      </form>`;
  },
  mount() {
    if (!cartRows().length) return;
    const form = $("#checkout");
    const d = state.draft;

    form.addEventListener("input", (ev) => {
      const el = ev.target;
      if (el.name === "phone") el.value = formatPhone(el.value);
      if (el.name && el.name in d) { d[el.name] = el.value; saveDraft(); }
      if (state.errors[el.name]) { delete state.errors[el.name]; el.removeAttribute("aria-invalid"); el.closest(".field")?.classList.remove("invalid"); el.closest(".field")?.querySelector(".field-error")?.remove(); }
    });
    form.addEventListener("focusout", (ev) => {
      const el = ev.target;
      if (["name", "phone"].includes(el.name) && el.value) {
        const err = validate()[el.name];
        if (err) { state.errors[el.name] = err; markError(el, err); }
      }
    });
    form.addEventListener("submit", (ev) => { ev.preventDefault(); placeOrder(); });
    $("#cartItems").addEventListener("click", onCartClick);

    // Xarita
    const map = GeoKit.create($("#pickMap"), { center: d.lat ? [d.lat, d.lng] : [CONFIG.restaurant.lat, CONFIG.restaurant.lng], zoom: 13 });
    let marker = null;
    const setPoint = async (lat, lng, fromUser) => {
      d.lat = +lat.toFixed(6); d.lng = +lng.toFixed(6);
      delete state.errors.location;
      saveDraft();
      if (map) {
        if (!marker) {
          marker = L.marker([d.lat, d.lng], { draggable: true, icon: GeoKit.pinIcon("customer", "🏠"), title: t("map.customer") }).addTo(map);
          marker.on("dragend", () => { const p = marker.getLatLng(); setPoint(p.lat, p.lng, true); });
        } else marker.setLatLng([d.lat, d.lng]);
        if (routeLine) routeLine.setLatLngs([[CONFIG.restaurant.lat, CONFIG.restaurant.lng], [d.lat, d.lng]]);
        else routeLine = L.polyline([[CONFIG.restaurant.lat, CONFIG.restaurant.lng], [d.lat, d.lng]], { weight: 3, dashArray: "6 8", className: "route-line" }).addTo(map);
      }
      $("#summary").innerHTML = summaryHTML();
      if (fromUser) {
        const addrInput = $("#f-address");
        if (addrInput && (!addrInput.value || addrInput.dataset.auto === "1")) {
          const text = await GeoKit.reverseGeocode(d.lat, d.lng, state.lang);
          if (text && $("#f-address") === addrInput) {
            addrInput.value = text; addrInput.dataset.auto = "1"; d.address = text; saveDraft();
            addrInput.dispatchEvent(new Event("input", { bubbles: true }));
          }
        }
      }
    };
    let routeLine = null;
    if (map) {
      GeoKit.restaurantMarker(map);
      map.on("click", (e) => setPoint(e.latlng.lat, e.latlng.lng, true));
      if (d.lat != null) setPoint(d.lat, d.lng, false);
    }
    $("#f-address").addEventListener("keydown", (e) => { e.target.dataset.auto = "0"; });

    $("#locateBtn").addEventListener("click", async (ev) => {
      const btn = ev.currentTarget;
      const label = btn.querySelector("span");
      btn.disabled = true; btn.classList.add("loading"); label.textContent = t("cart.locating");
      try {
        const p = await GeoKit.locate();
        await setPoint(p.lat, p.lng, true);
        if (map) map.setView([p.lat, p.lng], 16);
        toast(t("geo.ok"), { type: "success" });
      } catch (err) {
        toast(t("geo." + (err.message === "denied" ? "denied" : err.message === "unsupported" ? "unsupported" : "fail")), { type: "error" });
      } finally {
        btn.disabled = false; btn.classList.remove("loading"); label.textContent = t("cart.locate");
      }
    });
  }
};

function cartItemsHTML() {
  return cartRows().map((r) => `
    <li class="cart-item">
      <span class="thumb">${r.food.emoji}</span>
      <div class="cart-info"><b>${esc(foodName(r.food))}</b><small>${money(r.food.price)} / ${esc(t("common.pcs"))}</small></div>
      <div class="stepper" role="group" aria-label="${esc(foodName(r.food))}">
        <button type="button" data-qty="${r.food.id}" data-delta="-1" aria-label="${esc(t("cart.decrease"))}">${icon("minus")}</button>
        <b>${r.q}</b>
        <button type="button" data-qty="${r.food.id}" data-delta="1" aria-label="${esc(t("cart.increase"))}">${icon("plus")}</button>
      </div>
      <b class="line-total">${money(r.food.price * r.q)}</b>
      <button type="button" class="icon-btn subtle" data-remove="${r.food.id}" aria-label="${esc(t("cart.remove"))}: ${esc(foodName(r.food))}">${icon("trash")}</button>
    </li>`).join("");
}

function summaryHTML() {
  const d = state.draft;
  const sub = cartSubtotal();
  const q = quote(d.lat, d.lng);
  const fee = q ? q.fee : CONFIG.baseDelivery;
  const eta = q ? cookMinutes(cartRows().map((r) => ({ id: r.food.id }))) + q.rideMin : null;
  const outOfZone = q && !q.inZone;
  return `<h2>${esc(t("cart.summary"))}</h2>
    <dl class="totals">
      <div><dt>${esc(t("cart.subtotal"))} (${cartCount()})</dt><dd>${money(sub)}</dd></div>
      <div><dt>${esc(t("cart.distance"))}</dt><dd>${q ? q.km.toFixed(1) + " " + esc(t("common.km")) : `<span class="muted">${esc(t("cart.pickOnMap"))}</span>`}</dd></div>
      <div><dt>${esc(t("cart.delivery"))}</dt><dd>${money(fee)}</dd></div>
      <div><dt>${esc(t("cart.eta"))}</dt><dd>${eta ? "≈ " + eta + " " + esc(t("common.min")) : "—"}</dd></div>
      <div class="grand"><dt>${esc(t("cart.total"))}</dt><dd>${money(sub + fee)}</dd></div>
    </dl>
    ${outOfZone ? `<p class="callout danger">${icon("alert")}${esc(t("err.zone", { km: q.km.toFixed(1), max: CONFIG.maxDistanceKm }))}</p>` : ""}
    <button type="submit" form="checkout" class="btn orange block big" ${outOfZone ? "disabled" : ""}>${esc(t("cart.place"))} · ${money(sub + fee)}</button>
    <p class="secure">${icon("shield")}${esc(t("cart.secure"))}</p>`;
}

function onCartClick(ev) {
  const b = ev.target.closest("button");
  if (!b) return;
  if (b.dataset.qty) setQty(+b.dataset.qty, (state.cart[b.dataset.qty] || 0) + Number(b.dataset.delta));
  else if (b.dataset.remove) setQty(+b.dataset.remove, 0);
  else return;
  if (!cartRows().length) return render();
  $("#cartItems").innerHTML = cartItemsHTML();
  $("#summary").innerHTML = summaryHTML();
}

function formatPhone(v) {
  let digits = v.replace(/\D/g, "");
  if (!digits.startsWith("998")) digits = "998" + digits.replace(/^998/, "");
  digits = digits.slice(0, 12);
  const p = [digits.slice(0, 3), digits.slice(3, 5), digits.slice(5, 8), digits.slice(8, 10), digits.slice(10, 12)].filter(Boolean);
  return "+" + p.join(" ");
}

function validate() {
  const d = state.draft, e = {};
  if ((d.name || "").trim().replace(/[^\p{L}]/gu, "").length < 3) e.name = t("err.name");
  if (!/^\+998\d{9}$/.test((d.phone || "").replace(/\s/g, ""))) e.phone = t("err.phone");
  if ((d.address || "").trim().length < 4) e.address = t("err.address");
  const q = quote(d.lat, d.lng);
  if (q && !q.inZone) e.location = t("err.zone", { km: q.km.toFixed(1), max: CONFIG.maxDistanceKm });
  return e;
}
function markError(el, msg) {
  const f = el.closest(".field");
  if (!f || f.querySelector(".field-error")) return;
  f.classList.add("invalid");
  el.setAttribute("aria-invalid", "true");
  el.setAttribute("aria-describedby", "err-" + el.name);
  f.insertAdjacentHTML("beforeend", `<p class="field-error" id="err-${el.name}">${icon("alert")}${esc(msg)}</p>`);
}

function placeOrder() {
  const errors = validate();
  state.errors = errors;
  if (Object.keys(errors).length) {
    render();
    toast(t("err.form"), { type: "error" });
    const first = $(".field.invalid .input");
    if (first) first.focus();
    return;
  }
  const d = state.draft;
  const o = makeOrder({
    id: "SO-" + String(Date.now()).slice(-6),
    name: d.name.trim(), phone: d.phone.trim(), address: d.address.trim(),
    lat: d.lat ?? CONFIG.restaurant.lat + 0.008, lng: d.lng ?? CONFIG.restaurant.lng + 0.01,
    items: cartRows().map((r) => ({ id: r.food.id, q: r.q, price: r.food.price })),
    payment: d.payment, note: d.note.trim(), createdAt: Date.now()
  });
  state.orders.unshift(o);
  saveOrders();
  state.cart = {};
  saveCart();
  d.note = "";
  state.trackId = o.id;
  toast(t("order.placed", { id: o.id }), { type: "success", timeout: 4500 });
  go("tracking");
}

/* Kuzatish */
Pages.tracking = {
  view() {
    if (!state.orders.length) {
      return `${pageHead(t("track.eyebrow"), t("track.title"), t("track.desc"))}
        <section class="card">${emptyState("tracking", t("track.empty"), t("track.emptyHint"), `<a class="btn orange" href="#/menu">${esc(t("dash.cta"))}</a>`)}</section>`;
    }
    const o = state.orders.find((x) => x.id === state.trackId) || state.orders[0];
    state.trackId = o.id;
    const steps = ["new", "cooking", "delivering", "done"];
    const idx = steps.indexOf(o.status);
    const cancelled = o.status === "cancelled";
    const selector = `<label class="select-wrap"><span class="label-inline">${esc(t("track.select"))}</span>
      <select id="trackSel" class="select">${state.orders.map((x) => `<option value="${esc(x.id)}" ${x.id === o.id ? "selected" : ""}>${esc(x.id)} · ${esc(t("status." + x.status))} · ${esc(fmtDateTime(x.createdAt))}</option>`).join("")}</select></label>`;
    return `${pageHead(t("track.eyebrow"), t("track.title"), t("track.desc"), selector)}
      <section class="card track-hero ${cancelled ? "is-cancelled" : ""}">
        <div class="track-status">
          <div>${pill(o.status)}<h2>${esc(o.id)}</h2><p class="eta" id="etaText">${esc(etaText(o))}</p></div>
          <div class="track-actions">
            ${["new", "cooking"].includes(o.status) ? `<button class="btn ghost danger-text" data-cancel="${esc(o.id)}">${icon("x")}${esc(t("track.cancel"))}</button>` : ""}
            ${["done", "cancelled"].includes(o.status) ? `<button class="btn ghost" data-repeat="${esc(o.id)}">${icon("refresh")}${esc(t("track.repeat"))}</button>` : ""}
          </div>
        </div>
        ${cancelled ? `<p class="callout danger">${icon("alert")}${esc(t("track.cancelledMsg"))}</p>` : `
        <ol class="progress" aria-label="${esc(t("track.history"))}">
          ${steps.map((s, i) => {
            const cls = i < idx || o.status === "done" ? "done" : i === idx ? "current" : "";
            const at = statusAt(o, s);
            return `<li class="${cls}" ${i === idx ? 'aria-current="step"' : ""}><span class="dot">${i < idx || o.status === "done" ? icon("check") : i + 1}</span><b>${esc(t("status." + s))}</b><small>${at ? esc(fmtTime(at)) : "—"}</small></li>`;
          }).join("")}
        </ol>`}
      </section>
      <div class="grid two">
        <section class="card">
          <div class="card-head"><h2>${esc(t("track.deliveryInfo"))}</h2>${o.status === "delivering" ? `<span class="pill s-live"><i></i>${esc(t("track.demoSpeed"))}</span>` : ""}</div>
          <div class="map" id="trackMap"></div>
          <dl class="info">
            <div><dt>${esc(t("track.customer"))}</dt><dd>${esc(o.name)} · <a href="tel:${esc(o.phone.replace(/\s/g, ""))}">${esc(o.phone)}</a></dd></div>
            <div><dt>${esc(t("cart.address"))}</dt><dd>${esc(o.address)} <span class="muted">(${o.km} ${esc(t("common.km"))})</span></dd></div>
            <div><dt>${esc(t("track.payment"))}</dt><dd>${esc(t("pay." + o.payment))}</dd></div>
            ${o.note ? `<div><dt>${esc(t("track.note"))}</dt><dd>${esc(o.note)}</dd></div>` : ""}
          </dl>
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t("track.composition"))}</h2></div>
          <ul class="cart-items compact">${o.items.map((i) => { const f = foodById(i.id); return `<li class="cart-item"><span class="thumb">${f ? f.emoji : "🍽️"}</span><div class="cart-info"><b>${esc(foodName(f))}</b><small>${i.q} ${esc(t("common.pcs"))} × ${money(i.price)}</small></div><b class="line-total">${money(i.price * i.q)}</b></li>`; }).join("")}</ul>
          <dl class="totals">
            <div><dt>${esc(t("cart.subtotal"))}</dt><dd>${money(o.subtotal)}</dd></div>
            <div><dt>${esc(t("cart.delivery"))}</dt><dd>${money(o.delivery)}</dd></div>
            <div class="grand"><dt>${esc(t("cart.total"))}</dt><dd>${money(o.total)}</dd></div>
          </dl>
          <h3 class="sub">${esc(t("track.history"))}</h3>
          <ul class="timeline">${o.history.slice().reverse().map((h) => `<li>${pill(h.s)}<time>${esc(fmtDateTime(h.at))}</time></li>`).join("")}</ul>
        </section>
      </div>`;
  },
  mount() {
    const o = state.orders.find((x) => x.id === state.trackId);
    if (!o) return;
    const map = GeoKit.create($("#trackMap"), { center: [o.lat, o.lng], zoom: 13 });
    if (!map) return;
    GeoKit.restaurantMarker(map);
    L.marker([o.lat, o.lng], { icon: GeoKit.pinIcon("customer", "🏠"), title: t("map.customer") }).addTo(map).bindTooltip(t("map.customer"));
    const a = [CONFIG.restaurant.lat, CONFIG.restaurant.lng], b = [o.lat, o.lng];
    L.polyline([a, b], { weight: 3, dashArray: "6 8", className: "route-line" }).addTo(map);
    map.fitBounds([a, b], { padding: [40, 40] });
    if (["delivering", "done"].includes(o.status)) {
      const courier = L.marker(a, { icon: GeoKit.pinIcon("courier", "🛵"), title: t("map.courier"), zIndexOffset: 500 }).addTo(map);
      const step = () => {
        const p = courierProgress(o);
        courier.setLatLng([a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p]);
      };
      step();
      live.tick = () => { step(); const el = $("#etaText"); if (el) el.textContent = etaText(o); };
    }
  }
};

function etaText(o) {
  if (o.status === "new") return t("track.waitAccept");
  if (o.status === "cooking") {
    const left = Math.max(1, Math.ceil(o.cookMin - (Date.now() - statusAt(o, "cooking")) / 60000));
    return t("track.etaCook", { n: left });
  }
  if (o.status === "delivering") {
    const p = courierProgress(o);
    return p >= 1 ? t("track.arrived") : t("track.etaLeft", { n: Math.max(1, Math.ceil(o.rideMin * (1 - p))) });
  }
  if (o.status === "done") return t("track.deliveredAt", { time: fmtDateTime(statusAt(o, "done")) });
  return t("track.cancelledMsg");
}

/* Restoran */
Pages.restaurant = {
  view() {
    const os = state.orders;
    const count = (s) => os.filter((o) => o.status === s).length;
    const filters = ["active", ...STATUSES, "all"];
    const list = os.filter((o) => state.restFilter === "all" || (state.restFilter === "active" ? ["new", "cooking"].includes(o.status) : o.status === state.restFilter));
    const fLabel = (f) => (f === "active" ? t("stat.active") : f === "all" ? t("common.all") : t("status." + f));
    const fCount = (f) => (f === "all" ? os.length : f === "active" ? count("new") + count("cooking") : count(f));
    return `${pageHead(t("rest.eyebrow"), t("rest.title"), t("rest.desc"))}
      <section class="grid stats">
        ${statCard(t("status.new"), count("new"), t("rest.accept"), "bag", "tone-orange")}
        ${statCard(t("status.cooking"), count("cooking"), t("rest.ready"), "restaurant", "tone-blue")}
        ${statCard(t("status.delivering"), count("delivering"), t("map.courier"), "courier", "tone-violet")}
        ${statCard(t("status.done"), count("done"), t("stat.doneHint"), "check", "tone-green")}
      </section>
      <section class="card">
        <div class="card-head"><h2>${esc(t("rest.queue"))}</h2></div>
        <div class="chips" role="group">${filters.map((f) => `<button class="chip ${state.restFilter === f ? "active" : ""}" aria-pressed="${state.restFilter === f}" data-rfilter="${f}">${esc(fLabel(f))} <span class="chip-count">${fCount(f)}</span></button>`).join("")}</div>
        ${list.length ? `<div class="table-wrap"><table class="table responsive">
          <thead><tr><th>${esc(t("rest.th.order"))}</th><th>${esc(t("rest.th.customer"))}</th><th>${esc(t("rest.th.items"))}</th><th>${esc(t("rest.th.total"))}</th><th>${esc(t("rest.th.status"))}</th><th>${esc(t("rest.th.action"))}</th></tr></thead>
          <tbody>${list.map((o) => `<tr>
            <td data-label="${esc(t("rest.th.order"))}"><div><b>${esc(o.id)}</b><br><span class="muted">${esc(fmtDateTime(o.createdAt))}</span></div></td>
            <td data-label="${esc(t("rest.th.customer"))}"><div>${esc(o.name)}<br><span class="muted">${esc(o.address)}</span></div></td>
            <td data-label="${esc(t("rest.th.items"))}"><div>${o.items.map((i) => `${(foodById(i.id) || {}).emoji || ""} ${esc(foodName(foodById(i.id)))} ×${i.q}`).join("<br>")}${o.note ? `<br><span class="note">✎ ${esc(o.note)}</span>` : ""}</div></td>
            <td data-label="${esc(t("rest.th.total"))}"><div><b>${money(o.total)}</b></div></td>
            <td data-label="${esc(t("rest.th.status"))}"><div>${pill(o.status)}</div></td>
            <td data-label="${esc(t("rest.th.action"))}" class="actions">${restActions(o)}</td>
          </tr>`).join("")}</tbody></table></div>`
        : emptyState("check", t("empty.orders"), "")}
      </section>`;
  }
};
function restActions(o) {
  if (o.status === "new") return `<button class="btn small" data-status="cooking" data-id="${esc(o.id)}">${icon("check")}${esc(t("rest.accept"))}</button><button class="btn small ghost danger-text" data-reject="${esc(o.id)}">${esc(t("rest.cancel"))}</button>`;
  if (o.status === "cooking") return `<button class="btn small orange" data-status="delivering" data-id="${esc(o.id)}">${icon("courier")}${esc(t("rest.ready"))}</button>`;
  return `<span class="muted">${esc(t("rest.noAction"))}</span>`;
}

/* Kuryer */
Pages.courier = {
  view() {
    const tasks = state.orders.filter((o) => ["cooking", "delivering"].includes(o.status));
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const doneToday = state.orders.filter((o) => o.status === "done" && statusAt(o, "done") >= today.getTime()).length;
    return `${pageHead(t("courier.eyebrow"), t("courier.title"), t("courier.desc"))}
      <section class="grid stats three">
        ${statCard(t("courier.ready"), tasks.filter((o) => o.status === "cooking").length, t("courier.waiting"), "restaurant", "tone-blue")}
        ${statCard(t("courier.onWay"), tasks.filter((o) => o.status === "delivering").length, t("status.delivering"), "courier", "tone-violet")}
        ${statCard(t("courier.doneToday"), doneToday, t("stat.doneHint"), "check", "tone-green")}
      </section>
      <div class="grid two">
        <section class="card">
          <div class="card-head"><h2>${esc(t("courier.tasks"))}</h2></div>
          ${tasks.length ? `<ul class="task-list">${tasks.map((o) => `
            <li class="task">
              <div class="task-top"><b>${esc(o.id)}</b>${pill(o.status)}</div>
              <p class="task-addr">${icon("tracking")}${esc(o.address)} · <b>${o.km} ${esc(t("common.km"))}</b></p>
              <p class="muted">${esc(o.name)} · ${esc(itemsText(o))}</p>
              <div class="task-actions">
                <a class="btn small ghost" href="tel:${esc(o.phone.replace(/\s/g, ""))}">${icon("phone")}${esc(t("courier.call"))}</a>
                ${o.status === "delivering" ? `<button class="btn small" data-status="done" data-id="${esc(o.id)}">${icon("check")}${esc(t("courier.deliver"))}</button>` : `<span class="muted small">${icon("clock")}${esc(t("courier.waiting"))}</span>`}
              </div>
            </li>`).join("")}</ul>` : emptyState("courier", t("courier.empty"), "")}
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t("courier.mapTitle"))}</h2></div>
          <div class="map tall" id="courierMap"></div>
        </section>
      </div>`;
  },
  mount() {
    const map = GeoKit.create($("#courierMap"), { zoom: 13 });
    if (!map) return;
    GeoKit.restaurantMarker(map);
    const tasks = state.orders.filter((o) => ["cooking", "delivering"].includes(o.status));
    const pts = [[CONFIG.restaurant.lat, CONFIG.restaurant.lng]];
    const movers = [];
    tasks.forEach((o) => {
      pts.push([o.lat, o.lng]);
      L.marker([o.lat, o.lng], { icon: GeoKit.pinIcon("customer", "🏠"), title: o.id })
        .addTo(map).bindPopup(`<b>${esc(o.id)}</b><br>${esc(o.address)}<br>${esc(t("status." + o.status))}`);
      if (o.status === "delivering") {
        const m = L.marker(pts[0], { icon: GeoKit.pinIcon("courier", "🛵"), zIndexOffset: 500 }).addTo(map);
        movers.push([o, m]);
      }
    });
    if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40] });
    const step = () => movers.forEach(([o, m]) => {
      const p = courierProgress(o);
      m.setLatLng([CONFIG.restaurant.lat + (o.lat - CONFIG.restaurant.lat) * p, CONFIG.restaurant.lng + (o.lng - CONFIG.restaurant.lng) * p]);
    });
    step();
    if (movers.length) live.tick = step;
  }
};

/* Analitika */
Pages.admin = {
  view() {
    const os = state.orders;
    const valid = os.filter((o) => o.status !== "cancelled");
    const done = os.filter((o) => o.status === "done");
    const revenue = done.reduce((s, o) => s + o.total, 0);
    const avg = valid.length ? valid.reduce((s, o) => s + o.total, 0) / valid.length : 0;
    const sold = {};
    valid.forEach((o) => o.items.forEach((i) => { sold[i.id] = (sold[i.id] || 0) + i.q; }));
    const top = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const maxSold = Math.max(1, ...top.map((x) => x[1]));
    const cancelRate = os.length ? Math.round((os.filter((o) => o.status === "cancelled").length / os.length) * 100) : 0;
    return `${pageHead(t("admin.eyebrow"), t("admin.title"), t("admin.desc"), `<button class="btn ghost" id="resetBtn">${icon("refresh")}${esc(t("admin.reset"))}</button>`)}
      <section class="grid stats">
        ${statCard(t("stat.total"), os.length, `${t("status.cancelled")}: ${cancelRate}%`, "bag")}
        ${statCard(t("stat.revenue"), money(revenue), t("stat.revenueHint"), "admin", "tone-orange")}
        ${statCard(t("stat.avg"), money(avg), t("stat.total"), "cart", "tone-blue")}
        ${statCard(t("admin.catalog"), FOODS.length, t("nav.menu"), "menu", "tone-green")}
      </section>
      <div class="grid two">
        <section class="card">
          <div class="card-head"><h2>${esc(t("admin.distribution"))}</h2></div>
          <ul class="dist">${STATUSES.map((s) => { const n = os.filter((o) => o.status === s).length; const pct = os.length ? Math.round((n / os.length) * 100) : 0; return `<li><div class="dist-row">${pill(s)}<b>${n} <span class="muted">· ${pct}%</span></b></div><div class="meter" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(t("status." + s))}"><span class="s-${s}" style="width:${pct}%"></span></div></li>`; }).join("")}</ul>
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t("admin.top"))}</h2></div>
          ${top.length ? `<ol class="top-list">${top.map(([id, n], i) => { const f = foodById(id); return `<li><span class="rank">${i + 1}</span><span class="thumb">${f.emoji}</span><span class="top-name">${esc(foodName(f))}<span class="meter thin"><span style="width:${(n / maxSold) * 100}%"></span></span></span><b>${n}</b></li>`; }).join("")}</ol>` : `<p class="muted">${esc(t("admin.noSales"))}</p>`}
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h2>${esc(t("dash.week"))}</h2><span class="muted">${esc(t("dash.weekHint"))}</span></div>
        ${weekChart()}
      </section>
      <section class="card">
        <div class="card-head"><h2>${esc(t("admin.catalog"))}</h2></div>
        <div class="table-wrap"><table class="table responsive">
          <thead><tr><th>${esc(t("admin.th.food"))}</th><th>${esc(t("admin.th.category"))}</th><th>${esc(t("admin.th.rating"))}</th><th>${esc(t("admin.th.price"))}</th><th>${esc(t("admin.th.sold"))}</th></tr></thead>
          <tbody>${FOODS.map((f) => `<tr><td data-label="${esc(t("admin.th.food"))}">${f.emoji} ${esc(foodName(f))}</td><td data-label="${esc(t("admin.th.category"))}">${esc(t("cat." + f.cat))}</td><td data-label="${esc(t("admin.th.rating"))}"><span class="rating">${icon("star")}${f.rating.toFixed(1)}</span></td><td data-label="${esc(t("admin.th.price"))}">${money(f.price)}</td><td data-label="${esc(t("admin.th.sold"))}">${sold[f.id] || 0}</td></tr>`).join("")}</tbody>
        </table></div>
      </section>`;
  },
  mount() {
    $("#resetBtn").addEventListener("click", async () => {
      const ok = await confirmDialog({ title: t("admin.resetQ"), text: t("admin.resetText"), confirmLabel: t("admin.reset"), danger: true });
      if (!ok) return;
      state.orders = buildSeedOrders();
      state.cart = {};
      state.trackId = null;
      saveOrders(); saveCart();
      toast(t("admin.resetDone"), { type: "success" });
      render();
    });
  }
};

/* DFD */
Pages.dfd = {
  view() {
    const lvl = state.dfdLevel;
    const check = DFD.validate(lvl);
    const flows = DFD.flowList(lvl);
    return `${pageHead(t("dfd.eyebrow"), t("dfd.title"), t("dfd.desc"))}
      <div class="dfd-toolbar">
        <div class="segmented tabs" role="tablist" aria-label="${esc(t("dfd.title"))}">
          ${["context", "level0"].map((l) => `<button role="tab" aria-selected="${lvl === l}" class="${lvl === l ? "active" : ""}" data-level="${l}">${esc(t("dfd." + l))}</button>`).join("")}
        </div>
        <div class="dfd-actions">
          <button class="btn ${state.dfdAnim ? "ghost" : ""}" id="dfdAnim">${icon(state.dfdAnim ? "stop" : "play")}${esc(t(state.dfdAnim ? "dfd.stop" : "dfd.animate"))}</button>
          <button class="btn ghost" id="dfdExport">${icon("download")}${esc(t("dfd.export"))}</button>
          <button class="btn ghost" id="dfdPrint">${icon("print")}${esc(t("dfd.print"))}</button>
        </div>
      </div>
      <figure class="card dfd-canvas" role="tabpanel">
        ${DFD.svg(lvl, state.theme, { animate: state.dfdAnim })}
        <figcaption>
          <span><i class="lg entity"></i>${esc(t("dfd.legend.entity"))}</span>
          <span><i class="lg process"></i>${esc(t("dfd.legend.process"))}</span>
          ${lvl === "level0" ? `<span><i class="lg store"></i>${esc(t("dfd.legend.store"))}</span>` : ""}
          <span><i class="lg flow"></i>${esc(t("dfd.legend.flow"))}</span>
        </figcaption>
      </figure>
      <div class="grid two">
        <section class="card">
          <div class="card-head"><h2>${esc(t("dfd.rules"))}</h2>${check.ok ? `<span class="pill s-done"><i></i>✓</span>` : `<span class="pill s-cancelled"><i></i>!</span>`}</div>
          <ul class="rules">${["dfd.rule1", "dfd.rule2", "dfd.rule3", "dfd.rule4"].map((r) => `<li>${icon("check")}<span>${esc(t(r))}</span></li>`).join("")}</ul>
        </section>
        <section class="card">
          <div class="card-head"><h2>${esc(t("dfd.flows"))}</h2><span class="muted">${flows.length}</span></div>
          <div class="table-wrap"><table class="table">
            <thead><tr><th>${esc(t("dfd.th.from"))}</th><th>${esc(t("dfd.th.to"))}</th><th>${esc(t("dfd.th.data"))}</th></tr></thead>
            <tbody>${flows.map((f) => `<tr><td class="t-${f.fromType}">${esc(f.from)}</td><td class="t-${f.toType}">${esc(f.to)}</td><td>${esc(f.data)}</td></tr>`).join("")}</tbody>
          </table></div>
        </section>
      </div>`;
  },
  mount() {
    $(".dfd-toolbar").addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      if (b.dataset.level) { state.dfdLevel = b.dataset.level; render(); }
      else if (b.id === "dfdAnim") { state.dfdAnim = !state.dfdAnim; render(); }
      else if (b.id === "dfdExport") exportDfd();
      else if (b.id === "dfdPrint") window.print();
    });
  }
};

function exportDfd() {
  const svg = '<?xml version="1.0" encoding="UTF-8"?>\n' + DFD.svg(state.dfdLevel, state.theme, { background: true });
  const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `SmartOrder-DFD-${state.dfdLevel}-${state.lang}.svg`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  toast(t("dfd.exported"), { type: "success" });
}

/* ───────────────────────── Navigatsiya va render ───────────────────────── */
const NAV = [
  ["nav.group.client", [["dashboard", "home"], ["menu", "menu"], ["cart", "cart"], ["tracking", "tracking"]]],
  ["nav.group.staff", [["restaurant", "restaurant"], ["courier", "courier"]]],
  ["nav.group.manage", [["admin", "admin"], ["dfd", "dfd"]]]
];

function renderShell() {
  document.documentElement.lang = state.lang;
  document.title = t("meta.title");
  $$("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  $$("[data-i18n-attr]").forEach((el) => {
    el.dataset.i18nAttr.split(";").forEach((pair) => { const [attr, key] = pair.split(":"); el.setAttribute(attr, t(key)); });
  });
  $("#nav").innerHTML = NAV.map(([g, items]) => `
    <p class="nav-label">${esc(t(g))}</p>
    <ul>${items.map(([p, ic]) => `<li><a href="#/${p}" class="nav-link ${state.page === p ? "active" : ""}" ${state.page === p ? 'aria-current="page"' : ""}>${icon(ic)}<span>${esc(t("nav." + p))}</span>${p === "cart" ? `<span class="badge" id="cartBadge" ${cartCount() ? "" : "hidden"}>${cartCount()}</span>` : ""}</a></li>`).join("")}</ul>`).join("");
  $("#langSel").value = state.lang;
  $("#themeBtn").innerHTML = icon(state.theme === "dark" ? "sun" : "moon");
  $("#crumb").textContent = t("nav." + state.page);
}

function updateCartBadge() {
  const b = $("#cartBadge");
  if (!b) return;
  const n = cartCount();
  b.textContent = n;
  b.hidden = !n;
  b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
}

const live = { tick: null, timer: null };

function render(opts = {}) {
  GeoKit.destroyAll();
  live.tick = null;
  renderShell();
  const page = Pages[state.page] || Pages.dashboard;
  const content = $("#content");
  content.innerHTML = page.view();
  content.classList.remove("enter"); void content.offsetWidth; content.classList.add("enter");
  if (page.mount) page.mount();
  if (opts.focus) $("#pageTitle")?.focus({ preventScroll: true });
}

function go(page) {
  if (location.hash !== "#/" + page) location.hash = "#/" + page;
  else route();
}

function route() {
  if (location.hash && !location.hash.startsWith("#/")) return; // masalan, #content
  const p = (location.hash.replace(/^#\/?/, "").split("?")[0]) || "dashboard";
  const next = PAGES.includes(p) ? p : "dashboard";
  const changed = next !== state.page;
  state.page = next;
  if (changed) { state.errors = {}; window.scrollTo({ top: 0 }); }
  closeSidebar();
  render({ focus: changed });
}

function setLang(lang) {
  if (!I18N[lang]) return;
  state.lang = lang;
  currentLang = lang;
  Store.set("lang", lang);
  state.errors = {};
  render();
}
function setTheme(theme) {
  state.theme = theme;
  document.documentElement.dataset.theme = theme;
  $('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? "#0b1120" : "#f4f6fb");
  Store.set("theme", theme);
  render();
}

function openSidebar() { document.body.classList.add("nav-open"); $("#menuBtn").setAttribute("aria-expanded", "true"); }
function closeSidebar() { document.body.classList.remove("nav-open"); $("#menuBtn")?.setAttribute("aria-expanded", "false"); }

/* Umumiy hodisalar (event delegation) */
function bindGlobal() {
  window.addEventListener("hashchange", route);
  $(".skip-link").addEventListener("click", (e) => { e.preventDefault(); $("#content").focus(); });
  $("#langSel").addEventListener("change", (e) => setLang(e.target.value));
  $("#themeBtn").addEventListener("click", () => setTheme(state.theme === "dark" ? "light" : "dark"));
  $("#menuBtn").addEventListener("click", () => (document.body.classList.contains("nav-open") ? closeSidebar() : openSidebar()));
  $("#scrim").addEventListener("click", closeSidebar);

  const search = $("#search");
  search.addEventListener("input", (e) => {
    state.search = e.target.value;
    if (state.page !== "menu") go("menu"); else render();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeSidebar();
    if (e.key === "/" && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); search.focus(); }
  });

  $("#content").addEventListener("click", async (e) => {
    const el = e.target.closest("button, [data-track]");
    if (!el) return;
    const ds = el.dataset;
    if (ds.add) { addToCart(+ds.add); render(); updateCartBadge(); }
    else if (ds.qty && state.page === "menu") { setQty(+ds.qty, (state.cart[ds.qty] || 0) + Number(ds.delta)); render(); updateCartBadge(); }
    else if (ds.cat) { state.category = ds.cat; render(); }
    else if ("clearFilter" in ds) { state.category = "all"; state.search = ""; search.value = ""; render(); }
    else if (ds.track) { state.trackId = ds.track; go("tracking"); }
    else if (ds.rfilter) { state.restFilter = ds.rfilter; render(); }
    else if (ds.status && ds.id) setStatus(ds.id, ds.status);
    else if (ds.reject) {
      if (await confirmDialog({ title: t("rest.cancelQ", { id: ds.reject }), text: t("rest.cancelText"), confirmLabel: t("rest.cancel"), danger: true })) setStatus(ds.reject, "cancelled");
    } else if (ds.cancel) {
      if (await confirmDialog({ title: t("track.cancelQ"), text: t("track.cancelText"), confirmLabel: t("track.cancel"), danger: true })) setStatus(ds.cancel, "cancelled");
    } else if (ds.repeat) {
      const o = state.orders.find((x) => x.id === ds.repeat);
      if (o) { o.items.forEach((i) => { state.cart[i.id] = (state.cart[i.id] || 0) + i.q; }); saveCart(); toast(t("track.repeated"), { type: "success" }); go("cart"); }
    }
  });

  $("#content").addEventListener("change", (e) => {
    if (e.target.id === "sortSel") { state.sort = e.target.value; render(); }
    if (e.target.id === "trackSel") { state.trackId = e.target.value; render(); }
  });

  // Boshqa oynada (masalan, restoran paneli alohida tabda) oʻzgarish boʻlsa — sinxronlash
  window.addEventListener("storage", (e) => {
    if (!e.key || !e.key.startsWith(Store.prefix)) return;
    state.orders = Store.get("orders", state.orders);
    state.cart = Store.get("cart", state.cart);
    if (state.page === "cart") updateCartBadge(); else render();
  });

  // Jonli yangilanish: kuryer harakati va ETA
  live.timer = setInterval(() => { if (live.tick && !document.hidden) live.tick(); }, 1000);
}

/* ───────────────────────── Ishga tushirish ───────────────────────── */
function init() {
  const savedLang = Store.get("lang", null);
  const nav = (navigator.language || "uz").slice(0, 2);
  state.lang = savedLang || (I18N[nav] ? nav : "uz");
  currentLang = state.lang;
  const savedTheme = Store.get("theme", null);
  state.theme = savedTheme || (window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark");
  document.documentElement.dataset.theme = state.theme;

  loadState();
  $("#langSel").innerHTML = LANGS.map((l) => `<option value="${l.code}">${l.short} · ${l.label}</option>`).join("");
  bindGlobal();
  route();
}

document.addEventListener("DOMContentLoaded", init);
