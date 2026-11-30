/* =========================================================
   GadgetBoX — Shop page
   - Renders the product grid from PRODUCTS
   - Filters: search, category, brand, rating, color, price, sales
   - Sort by price
   - Desktop: filters apply live. Mobile (<768px): filters sit in a
     drawer and apply on "Apply Filters"; closing discards changes.
   - Mobile "Load More" paging
   Runs before main.js so cart + wishlist bind to the rendered cards.
   ========================================================= */
(function () {
  "use strict";

  /* ---------- Product data ----------
     brand / color / sales are prototype placeholder values. */
  const PRODUCTS = [
    { id: "p1", name: "Gaming Laptop",       img: "p-gaming-laptop.png", alt: "Gaming laptop on a wooden desk",                   cats: ["laptop", "gaming"],    brand: "lenovo",  color: "black",  sales: "high",   rating: 4.9, was: 120000, now: 96000, stock: "in",  off: 20 },
    { id: "p2", name: "Bluetooth Mouse",     img: "p-mouse.png",         alt: "Two white and yellow Bluetooth mice",              cats: ["accessories"], brand: "huawei", color: "white", sales: "medium", rating: 4.2, was: 5000,   now: 3500,  stock: "in",  off: 30 },
    { id: "p3", name: "Mechanical Keyboard", img: "p-keyboard.png",      alt: "Mechanical keyboard with orange and white keycaps", cats: ["accessories", "gaming"], brand: "nokia",  color: "white", sales: "medium", rating: 4.6, was: 8000,   now: 6400,  stock: "low", off: 20 },
    { id: "p5", name: "Smartwatch",          img: "p-smartwatch.png",    alt: "Smartwatch with a black mesh strap",               cats: ["gadgets", "phone"],     brand: "apple",   color: "black",  sales: "low",    rating: 4.3, was: 7500,   now: 6000,  stock: "in",  off: 20 },
    { id: "p4", name: "Wireless Headphones", img: "p-headphones.png",    alt: "Black over-ear wireless headphones",               cats: ["headphone"], brand: "jbl",     color: "black",  sales: "high",   rating: 4.7, was: 12000,  now: 9600,  stock: "in",  off: 20 },
    { id: "p8", name: "Wireless Earbuds",    img: "p-earbuds.png",       alt: "White wireless earbuds above their case",          cats: ["headphone", "gadgets"], brand: "apple",   color: "white",  sales: "high",   rating: 4.4, was: 6000,   now: 4800,  stock: "low", off: 20 },
    { id: "p7", name: "HP Laptop",           img: "p-slim-laptop.png",   alt: "Slim dark laptop with copper trim",                cats: ["laptop"],    brand: "hp",      color: "black",  sales: "low",    rating: 5.0, was: 30000,  now: 25000, stock: "in",  off: 30 },
    { id: "p6", name: "Samsung Tab",         img: "p-tablet.png",        alt: "Tablet attached to a keyboard cover",              cats: ["tab"],       brand: "samsung", color: "black",  sales: "medium", rating: 5.0, was: 30000,  now: 25000, stock: "low", off: 20 }
  ];

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const grid = $("#shopGrid");
  if (!grid) return;

  const form = $("#filterForm");
  const panel = $("#shopFilters");
  const backdrop = $("#filtersBackdrop");
  const statusEl = $("#shopStatus");
  const emptyEl = $("#shopEmpty");
  const moreBtn = $("#loadMore");
  const countEl = $("#filterCount");
  const headerSearch = $("#searchInput");
  const sideSearch = $("#sideSearch");
  const drawerMQ = window.matchMedia("(max-width: 767px)");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const PAGE = 6;

  const fmt = (n) => "BDT " + n.toLocaleString("en-US");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* ---------- Render cards once ---------- */
  const star = '<img src="assets/icons/star.svg" alt="">';
  // Prototype: every product's "View Details" opens the single product page
  const DETAILS_URL = "product.html";

  grid.innerHTML = PRODUCTS.map((p) => `
    <article class="product-card" data-id="${p.id}" data-name="${esc(p.name)}">
      <div class="product-card__media">
        <img src="assets/images/${p.img}" alt="${esc(p.alt)}" loading="lazy">
        <div class="product-card__badges">
          <span class="pill ${p.stock === "in" ? "pill--in" : "pill--low"}">${p.stock === "in" ? "In stock" : "Low stock"}</span><span class="pill ${p.off >= 30 ? "pill--indigo" : "pill--blue"}">${p.off}% Off</span>
        </div>
      </div>
      <div class="product-card__body">
        <h3 class="product-card__title">${esc(p.name)}</h3>
        <div class="rating"><span class="stars" aria-hidden="true">${star.repeat(5)}</span><span class="rating__value"><span class="visually-hidden">Rated </span>${p.rating.toFixed(1)}</span></div>
        <p class="price"><s><span class="visually-hidden">Was </span>${fmt(p.was)}</s> <span class="price__now"><span class="visually-hidden">Now </span>${fmt(p.now)}</span></p>
        <div class="product-card__actions">
          <a href="${DETAILS_URL}" class="btn btn--details">View Details</a>
        </div>
      </div>
    </article>`).join("");

  const cardById = {};
  $$(".product-card", grid).forEach((el) => { cardById[el.dataset.id] = el; });

  /* Rating option stars */
  $$(".f-stars").forEach((el) => {
    const n = Number(el.dataset.stars);
    el.innerHTML = Array.from({ length: 5 }, (_, i) =>
      `<img src="assets/icons/${i < n ? "star-sm" : "star-sm-empty"}.svg" width="16" height="16" alt="">`).join("");
  });

  /* ---------- Read filter state ---------- */
  const radio = (name) => { const el = form.querySelector(`input[name="${name}"]:checked`); return el ? el.value : ""; };
  const num = (el) => { const v = parseFloat(el.value); return Number.isFinite(v) && v >= 0 ? v : null; };

  function readState() {
    return {
      q: (sideSearch.value || "").trim().toLowerCase(),
      cat: radio("cat") === "all" ? "" : radio("cat"),
      brand: radio("brand"),
      rating: Number(radio("rating")) || 0,
      color: radio("color"),
      sales: radio("sales"),
      sort: radio("sort"),
      min: num($("#priceMin")),
      max: num($("#priceMax"))
    };
  }

  /* ---------- Apply ---------- */
  let limit = PAGE;

  function apply(resetPaging) {
    if (resetPaging) limit = PAGE;
    const s = readState();
    let lo = s.min, hi = s.max;
    if (lo !== null && hi !== null && lo > hi) [lo, hi] = [hi, lo];

    let list = PRODUCTS.filter((p) =>
      (!s.q || p.name.toLowerCase().includes(s.q) || p.brand.includes(s.q) || p.cats.some((c) => c.includes(s.q))) &&
      (!s.cat || p.cats.includes(s.cat)) &&
      (!s.brand || p.brand === s.brand) &&
      (!s.rating || p.rating >= s.rating) &&
      (!s.color || p.color === s.color) &&
      (!s.sales || p.sales === s.sales) &&
      (lo === null || p.now >= lo) &&
      (hi === null || p.now <= hi)
    );
    if (s.sort === "asc") list = list.slice().sort((a, b) => a.now - b.now);
    if (s.sort === "desc") list = list.slice().sort((a, b) => b.now - a.now);

    const paged = drawerMQ.matches;
    const visible = new Set(list.slice(0, paged ? limit : list.length).map((p) => p.id));

    // Reorder + show/hide
    list.forEach((p) => grid.appendChild(cardById[p.id]));
    PRODUCTS.forEach((p) => { cardById[p.id].hidden = !visible.has(p.id); });

    moreBtn.hidden = !paged || list.length <= limit;
    emptyEl.hidden = list.length !== 0;

    // Active filter count (sort is not a filter)
    const active = [s.q, s.cat, s.brand, s.rating, s.color, s.sales, s.min !== null || s.max !== null].filter(Boolean).length;
    if (countEl) { countEl.hidden = active === 0; countEl.textContent = active ? ` (${active})` : ""; }

    statusEl.hidden = active === 0;
    if (active) {
      statusEl.innerHTML = `Showing ${list.length} of ${PRODUCTS.length} products.<button type="button" data-clear-filters>Clear all</button>`;
    }
  }

  function clearControls() {
    form.reset();                       // restores "All" (the only default-checked input)
    syncSearch(sideSearch, "");
    $$("input[type=radio]", form).forEach((r) => { r.dataset.was = String(r.checked); });
  }

  /* ---------- Search: header + sidebar stay in sync ---------- */
  function syncSearch(from, value) {
    if (headerSearch && from !== headerSearch) headerSearch.value = value;
    if (from !== sideSearch) sideSearch.value = value;
  }
  let debounce;
  [headerSearch, sideSearch].forEach((input) => {
    if (!input) return;
    input.addEventListener("input", () => {
      syncSearch(input, input.value);
      clearTimeout(debounce);
      debounce = setTimeout(() => apply(true), 150);
    });
  });
  form.addEventListener("submit", (e) => { e.preventDefault(); apply(true); });

  /* ---------- Radios: click a selected option again to clear it (except Category) ---------- */
  $$("input[type=radio]", form).forEach((r) => { r.dataset.was = String(r.checked); });
  form.addEventListener("click", (e) => {
    const r = e.target.closest("input[type=radio]");
    if (!r) return;
    if (r.name !== "cat" && r.dataset.was === "true") {
      r.checked = false;
      r.dispatchEvent(new Event("change", { bubbles: true }));
    }
    $$(`input[name="${r.name}"]`, form).forEach((x) => { x.dataset.was = String(x.checked); });
  });

  // Desktop: live updates. Drawer: wait for "Apply Filters".
  form.addEventListener("change", (e) => {
    if (e.target === sideSearch) return;
    if (!drawerMQ.matches) apply(true);
  });
  $$("#priceMin, #priceMax").forEach((el) => el.addEventListener("input", () => {
    if (drawerMQ.matches) return;
    clearTimeout(debounce);
    debounce = setTimeout(() => apply(true), 300);
  }));

  /* ---------- Collapsible groups ---------- */
  $$(".f-group__head button", form).forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.closest(".f-group").classList.toggle("is-collapsed", !open);
    });
  });

  /* ---------- Clear all ---------- */
  document.addEventListener("click", (e) => {
    if (!e.target.closest("[data-clear-filters]")) return;
    clearControls();
    apply(true);
  });

  /* ---------- Load more (mobile) ---------- */
  moreBtn.addEventListener("click", () => { limit += PAGE; apply(false); });

  /* ---------- Mobile drawer ---------- */
  let snapshot = null;
  let opener = null;

  function serialize() {
    return $$("input", form).map((el) => (el.type === "radio" ? el.checked : el.value));
  }
  function restore(snap) {
    $$("input", form).forEach((el, i) => {
      if (el.type === "radio") { el.checked = snap[i]; el.dataset.was = String(snap[i]); }
      else el.value = snap[i];
    });
  }

  function openDrawer(focusSort, trigger) {
    if (!drawerMQ.matches) return;
    snapshot = serialize();
    opener = trigger || null;
    panel.classList.add("is-open");
    panel.setAttribute("role", "dialog");
    panel.setAttribute("aria-modal", "true");
    panel.setAttribute("aria-labelledby", "filtersTitle");
    backdrop.hidden = false;
    document.body.classList.add("no-scroll");
    const target = focusSort ? $("#sortGroup") : null;
    const scroller = form;
    scroller.scrollTop = target ? target.offsetTop - 8 : 0;
    $("#filtersClose").focus({ preventScroll: true });
  }

  function closeDrawer(discard) {
    if (!panel.classList.contains("is-open")) return;
    if (discard && snapshot) restore(snapshot);
    snapshot = null;
    panel.classList.remove("is-open");
    panel.removeAttribute("role");
    panel.removeAttribute("aria-modal");
    panel.removeAttribute("aria-labelledby");
    backdrop.hidden = true;
    document.body.classList.remove("no-scroll");
    if (opener) opener.focus({ preventScroll: true });
  }

  $$("[data-open-filters]").forEach((btn) => {
    btn.addEventListener("click", () => openDrawer(btn.dataset.openFilters === "sort", btn));
  });
  $("#filtersClose").addEventListener("click", () => closeDrawer(true));
  backdrop.addEventListener("click", () => closeDrawer(true));
  $("#filtersApply").addEventListener("click", () => {
    closeDrawer(false);
    apply(true);
    const top = $(".shop__results").getBoundingClientRect().top + window.scrollY - ($(".site-header").offsetHeight || 0) - 8;
    if (window.scrollY > top) window.scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
  });
  $("#filtersClear").addEventListener("click", clearControls);

  document.addEventListener("keydown", (e) => {
    if (!panel.classList.contains("is-open")) return;
    if (e.key === "Escape") { closeDrawer(true); return; }
    if (e.key === "Tab") {             // keep focus inside the drawer
      const f = $$("button, input, [tabindex]:not([tabindex='-1'])", panel).filter((el) => el.offsetParent !== null);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  drawerMQ.addEventListener("change", () => { closeDrawer(false); apply(true); });

  // Other pages link here as shop.html?q=... (search) or shop.html?cat=... (homepage category strip)
  try {
    const params = new URLSearchParams(location.search);
    const q = params.get("q");
    if (q) syncSearch(null, q);
    const cat = params.get("cat");
    const catInput = cat && form.querySelector(`input[name="cat"][value="${CSS.escape(cat)}"]`);
    if (catInput) {
      catInput.checked = true;
      $$("input[name=cat]", form).forEach((r) => { r.dataset.was = String(r.checked); });
    }
  } catch (e) { /* ignore */ }

  apply(true);
})();
