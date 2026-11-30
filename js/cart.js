/* =========================================================
   GadgetBoX — Cart page
   - Reads the saved cart (localStorage "gb_cart": { id: quantity })
   - Quantity − / +, Remove
   - Summary: subtotal, 5% discount (always), optional coupon, free shipping
   - Coupons: SAVE5 = extra 5%, BEAT20 = extra 20% (saved in "gb_coupon")
   Fires "gb:cart-change" so main.js updates the header cart count.
   ========================================================= */
(function () {
  "use strict";

  const CATALOG = window.GB_CATALOG || {};
  const PRICING = window.GB_PRICING;       // shared with checkout (js/catalog.js)
  const COUPONS = PRICING.COUPONS;
  const MAX_QTY = 99;

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const list = $("#cartList");
  if (!list) return;

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } }
  };

  const fmt = (n) => "BDT " + Math.round(n).toLocaleString("en-US");
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let cart = store.get("gb_cart", {});
  let coupon = store.get("gb_coupon", null);
  if (coupon && !COUPONS[coupon]) coupon = null;

  // Drop anything the catalog doesn't know about (e.g. old test data)
  Object.keys(cart).forEach((id) => { if (!CATALOG[id] || !(cart[id] > 0)) delete cart[id]; });

  function save() {
    store.set("gb_cart", cart);
    document.dispatchEvent(new CustomEvent("gb:cart-change"));
  }

  /* ---------- Toast ---------- */
  const toastEl = $("#toast");
  let toastTimer;
  function toast(html) {
    if (!toastEl) return;
    toastEl.innerHTML = html;
    toastEl.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("is-visible"), 2400);
  }

  /* ---------- Render ---------- */
  function itemHTML(id) {
    const p = CATALOG[id];
    const q = cart[id];
    return `
      <li class="cart-item" data-id="${id}">
        <img class="cart-item__img" src="assets/images/${p.img}" alt="" width="200" height="200">
        <div class="cart-item__body">
          <div class="cart-item__text">
            <h3 class="cart-item__name">${esc(p.name)}</h3>
            <p class="cart-item__unit">${fmt(p.price)}${q > 1 ? ` <span>each</span>` : ""}</p>
            <p class="cart-item__desc">${esc(p.desc)}</p>
          </div>
          <div class="cart-item__controls">
            <div class="qty" role="group" aria-label="Quantity of ${esc(p.name)}">
              <button type="button" class="qty__btn" data-qty="-1" aria-label="Decrease quantity"${q <= 1 ? " disabled" : ""}><img src="assets/icons/qty-minus.svg" width="20" height="20" alt=""></button>
              <span class="qty__value" aria-live="polite">${q}</span>
              <button type="button" class="qty__btn" data-qty="1" aria-label="Increase quantity"${q >= MAX_QTY ? " disabled" : ""}><img src="assets/icons/qty-plus.svg" width="20" height="20" alt=""></button>
            </div>
            <p class="cart-item__price"><span class="visually-hidden">Line total </span>${fmt(p.price * q)}</p>
            <button type="button" class="cart-item__remove" data-remove>Remove<span class="visually-hidden"> ${esc(p.name)}</span></button>
          </div>
        </div>
      </li>`;
  }

  function totals() { return PRICING.totals(cart, coupon); }

  function renderSummary() {
    const t = totals();
    const set = (key, text) => $$(`[data-sum="${key}"]`).forEach((el) => { el.textContent = text; });
    set("subtotal", fmt(t.subtotal));
    set("discount", "- " + fmt(t.discount));
    set("total", fmt(t.total));
    const row = $('[data-sum-row="coupon"]');
    row.hidden = !coupon;
    if (coupon) {
      set("couponLabel", `Coupon ${coupon} (${Math.round(COUPONS[coupon] * 100)}%)`);
      set("coupon", "- " + fmt(t.couponOff));
    }
  }

  function render() {
    const ids = Object.keys(cart);
    const empty = ids.length === 0;
    $("#cartLayout").hidden = empty;
    $("#cartEmpty").hidden = !empty;
    document.body.classList.toggle("cart-is-empty", empty);
    list.innerHTML = ids.map(itemHTML).join("");
    renderSummary();
  }

  /* ---------- Quantity + remove ---------- */
  list.addEventListener("click", (e) => {
    const item = e.target.closest(".cart-item");
    if (!item) return;
    const id = item.dataset.id;
    const name = CATALOG[id].name;

    const qtyBtn = e.target.closest("[data-qty]");
    if (qtyBtn) {
      cart[id] = Math.min(MAX_QTY, Math.max(1, cart[id] + Number(qtyBtn.dataset.qty)));
      save();
      const dir = qtyBtn.dataset.qty;
      render();
      // keep keyboard focus on the same button after re-render
      const again = $(`.cart-item[data-id="${id}"] [data-qty="${dir}"]`);
      if (again && !again.disabled) again.focus();
      else { const other = $(`.cart-item[data-id="${id}"] [data-qty]:not([disabled])`); if (other) other.focus(); }
      return;
    }

    if (e.target.closest("[data-remove]")) {
      const next = item.nextElementSibling || item.previousElementSibling;
      const nextId = next && next.dataset.id;
      delete cart[id];
      save();
      render();
      toast(`Removed <strong>${esc(name)}</strong> from cart`);
      const focusTo = nextId ? $(`.cart-item[data-id="${nextId}"] [data-remove]`) : $("#cartEmpty a");
      if (focusTo) focusTo.focus();
    }
  });

  /* ---------- Coupon ---------- */
  const couponInput = $("#couponInput");
  const couponMsg = $("#couponMsg");
  function setMsg(text, ok) {
    couponMsg.textContent = text;
    couponMsg.classList.toggle("is-ok", !!ok);
    couponMsg.classList.toggle("is-error", ok === false);
    couponInput.setAttribute("aria-invalid", String(ok === false));
  }
  if (coupon) { couponInput.value = coupon; setMsg(`Coupon ${coupon} applied: extra ${Math.round(COUPONS[coupon] * 100)}% off.`, true); }

  $("#couponForm").addEventListener("submit", (e) => {
    e.preventDefault();
    const code = couponInput.value.trim().toUpperCase();
    if (!code) {
      if (coupon) { coupon = null; store.set("gb_coupon", null); renderSummary(); setMsg("Coupon removed.", null); }
      else setMsg("Please enter a coupon code.", false);
      return;
    }
    if (!COUPONS[code]) { setMsg(`"${code}" isn't a valid coupon code.`, false); return; }
    coupon = code;
    couponInput.value = code;
    store.set("gb_coupon", code);
    renderSummary();
    setMsg(`Coupon ${code} applied: extra ${Math.round(COUPONS[code] * 100)}% off.`, true);
  });
  couponInput.addEventListener("input", () => { if (couponMsg.classList.contains("is-error")) setMsg("", null); });

  /* Keep in sync if the cart changes in another tab */
  window.addEventListener("storage", (e) => {
    if (e.key === "gb_cart") { cart = store.get("gb_cart", {}); Object.keys(cart).forEach((id) => { if (!CATALOG[id]) delete cart[id]; }); render(); document.dispatchEvent(new CustomEvent("gb:cart-change")); }
  });

  store.set("gb_cart", cart);   // persist the clean-up above
  render();
})();
