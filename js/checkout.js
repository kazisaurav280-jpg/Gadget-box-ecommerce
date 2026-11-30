/* =========================================================
   GadgetBoX — Checkout page
   - Pay Online (bKash / Rocket) or Cash On Delivery
   - Delivery address for both: choose, edit, add, delete
     (saved in localStorage "gb_addresses" + "gb_address_selected")
   - Summary from the saved cart + coupon (shared pricing in catalog.js)
   - Place order → saves the order ("gb_last_order"), empties the cart,
     opens order-confirmed.html. Online payment is a demo: no money moves.
   ========================================================= */
(function () {
  "use strict";

  const CATALOG = window.GB_CATALOG || {};
  const PRICING = window.GB_PRICING;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const form = $("#checkoutForm");
  if (!form) return;

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } },
    remove(key) { try { localStorage.removeItem(key); } catch (e) { /* ignore */ } }
  };
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = PRICING.fmt;

  const cart = store.get("gb_cart", {});
  const coupon = store.get("gb_coupon", null);
  const t = PRICING.totals(cart, coupon);

  /* ---------- Empty cart: nothing to check out ---------- */
  if (!t.ids.length) {
    $("#coLayout").hidden = true;
    $("#coEmpty").hidden = false;
    document.body.classList.add("co-is-empty");
    return;
  }

  /* ---------- Summary ---------- */
  $("#summaryItems").innerHTML = t.ids.map((id) => {
    const p = CATALOG[id], q = cart[id];
    return `
      <div class="co-item">
        <dl class="co-item__rows">
          <div><dt>Product Name :</dt><dd>${esc(p.name)}</dd></div>
          <div><dt>SKU :</dt><dd>${esc(p.sku || "-")}</dd></div>
          <div><dt>Quantity :</dt><dd>${q}</dd></div>
          <div><dt>Price :</dt><dd>${fmt(p.price * q)}</dd></div>
        </dl>
        <p class="co-item__line"><span>${esc(p.name)} × ${q}</span><span>${fmt(p.price * q)}</span></p>
      </div>`;
  }).join("");
  const setText = (key, text) => $$(`[data-co="${key}"]`).forEach((el) => { el.textContent = text; });
  setText("subtotal", fmt(t.subtotal));
  setText("discount", "- " + fmt(t.discount));
  setText("total", fmt(t.total));
  if (t.coupon) {
    $('[data-co-row="coupon"]').hidden = false;
    setText("couponLabel", `Coupon ${t.coupon} (${Math.round(t.couponRate * 100)}%)`);
    setText("coupon", "- " + fmt(t.couponOff));
  }

  /* ---------- Payment type ---------- */
  const methods = $("#methodsSection");
  const errorEl = $("#coError");
  function syncType() {
    const online = form.elements.paytype.value === "online";
    methods.hidden = !online;
    $$('input[name="method"]', form).forEach((r) => { r.disabled = !online; });
  }
  form.addEventListener("change", (e) => { if (e.target.name === "paytype") syncType(); });
  syncType();

  /* ---------- Addresses (shared address book: js/addresses.js) ---------- */
  const BOOK = window.GB_ADDRESSES;
  let addresses = BOOK.list();
  let selected = BOOK.defaultId(addresses);
  let editing = null;          // id being edited, or "new"

  const list = $("#addressList");
  const addBtn = $("#addAddress");
  const saveAddresses = () => { BOOK.save(addresses); BOOK.setDefault(selected); };
  const nameOf = (a) => `Address ${addresses.indexOf(a) + 1}`;
  const countryOptions = (current) => BOOK.COUNTRIES.map((c) => `<option${c === current ? " selected" : ""}>${esc(c)}</option>`).join("");

  function formHTML(a, isNew) {
    const v = a || { title: "", country: "Bangladesh", city: "", postal: "", street: "" };
    const key = isNew ? "new" : a.id;
    return `
      <div class="co-addr-form" data-form="${key}" role="group" aria-label="${isNew ? "New address" : "Edit " + esc(nameOf(a))}">
        <div class="co-addr-form__grid">
          <label class="co-addr-form__wide">Address title<input type="text" name="f-title" value="${esc(v.title)}" maxlength="40" autocomplete="off" placeholder="e.g. Home, Office"></label>
          <label>Country<select name="f-country" autocomplete="country-name">${countryOptions(v.country)}</select></label>
          <label>City<input type="text" name="f-city" value="${esc(v.city)}" maxlength="60" autocomplete="address-level2" placeholder="Enter city name" required></label>
          <label>Postal code<input type="text" name="f-postal" value="${esc(v.postal)}" maxlength="10" autocomplete="postal-code" inputmode="numeric" placeholder="e.g. 1205"></label>
          <label class="co-addr-form__wide">Address<input type="text" name="f-street" value="${esc(v.street)}" maxlength="160" autocomplete="street-address" placeholder="Street, Building, Apt" required></label>
        </div>
        <p class="co-addr-form__error" aria-live="polite"></p>
        <div class="co-addr-form__actions">
          <button type="button" class="co-btn co-btn--place co-btn--sm" data-save>Save address</button>
          <button type="button" class="co-btn co-btn--back co-btn--sm" data-cancel>Cancel</button>
          ${!isNew && addresses.length > 1 ? '<button type="button" class="co-addr-form__delete" data-delete>Delete</button>' : ""}
        </div>
      </div>`;
  }

  function renderAddresses(focusSel) {
    list.innerHTML = addresses.map((a) => {
      if (editing === a.id) return `<div class="co-address is-editing">${formHTML(a, false)}</div>`;
      const on = a.id === selected;
      return `
        <div class="co-address${on ? " is-selected" : ""}" data-id="${a.id}">
          <div class="co-address__top">
            <label class="co-radio co-address__label"><input type="radio" name="address" value="${a.id}"${on ? " checked" : ""}><span>${esc(nameOf(a))}</span></label>
            <button type="button" class="co-address__edit" data-edit="${a.id}">Edit<span class="visually-hidden"> ${esc(nameOf(a))}</span></button>
          </div>
          <p class="co-address__text">${a.title ? `<span class="co-address__title">${esc(a.title)}</span> · ` : ""}${esc(BOOK.format(a))}</p>
        </div>`;
    }).join("") + (editing === "new" ? `<div class="co-address is-editing">${formHTML(null, true)}</div>` : "");
    addBtn.hidden = editing !== null;
    if (focusSel) { const el = $(focusSel, list); if (el) el.focus(); }
  }

  list.addEventListener("change", (e) => {
    if (e.target.name !== "address") return;
    selected = e.target.value;
    saveAddresses();
    $$(".co-address", list).forEach((el) => el.classList.toggle("is-selected", el.dataset.id === selected));
    errorEl.textContent = "";
  });

  list.addEventListener("click", (e) => {
    const editBtn = e.target.closest("[data-edit]");
    if (editBtn) { editing = editBtn.dataset.edit; renderAddresses('[name="f-title"]'); return; }

    const box = e.target.closest(".co-addr-form");
    if (!box) return;
    const key = box.dataset.form;

    if (e.target.closest("[data-cancel]")) {
      editing = null;
      renderAddresses(key === "new" ? null : `[data-edit="${key}"]`);
      if (key === "new") addBtn.focus();
      return;
    }
    if (e.target.closest("[data-delete]")) {
      addresses = addresses.filter((a) => a.id !== key);
      if (selected === key) selected = addresses[0].id;
      editing = null; saveAddresses(); renderAddresses('input[name="address"]:checked');
      return;
    }
    if (e.target.closest("[data-save]")) saveForm(box, key);
  });

  // Enter inside the address form saves the address instead of placing the order
  list.addEventListener("keydown", (e) => {
    if (e.key !== "Enter") return;
    const box = e.target.closest(".co-addr-form");
    if (box && (e.target.tagName === "INPUT" || e.target.tagName === "SELECT")) { e.preventDefault(); saveForm(box, box.dataset.form); }
  });

  function saveForm(box, key) {
    const val = (n) => $(`[name="${n}"]`, box).value.trim();
    const data = { title: val("f-title"), country: val("f-country") || "Bangladesh", city: val("f-city"), postal: val("f-postal"), street: val("f-street") };
    const err = $(".co-addr-form__error", box);
    $$("input, select", box).forEach((i) => i.removeAttribute("aria-invalid"));
    const problem = BOOK.validate(data);
    if (problem) {
      err.textContent = problem.message;
      const bad = $(`[name="f-${problem.field}"]`, box); bad.setAttribute("aria-invalid", "true"); bad.focus();
      return;
    }
    if (key === "new") {
      const id = BOOK.newId();
      addresses.push({ id, ...data, title: data.title || "Other" });
      selected = id;
    } else {
      addresses = addresses.map((a) => (a.id === key ? { ...a, ...data } : a));
    }
    const focusId = key === "new" ? selected : key;
    editing = null; saveAddresses(); renderAddresses(`[data-edit="${focusId}"]`);
    errorEl.textContent = "";
  }

  addBtn.addEventListener("click", () => { editing = "new"; renderAddresses('[name="f-title"]'); });
  renderAddresses();

  /* ---------- Place order ---------- */
  let placing = false;
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    if (placing) return;
    if (editing !== null) {
      errorEl.textContent = "Please save or cancel the address you're editing first.";
      const f = $(".co-addr-form input", list); if (f) f.focus();
      return;
    }
    const addr = addresses.find((a) => a.id === selected);
    if (!addr) { errorEl.textContent = "Please choose a delivery address."; return; }

    const online = form.elements.paytype.value === "online";
    const method = online ? form.elements.method.value : "Cash On Delivery";
    placing = true;
    $$('button[type="submit"]').forEach((b) => { b.disabled = true; b.textContent = "Placing order…"; });

    // Order history (newest first) feeds My Orders on the account page
    const history = store.get("gb_orders", []);
    const orders = Array.isArray(history) ? history : [];
    let number;
    do { number = String(10000 + Math.floor(Math.random() * 90000)); }
    while (orders.some((o) => o.number === number) || /^7326[23]$|^73198$|^72914$/.test(number));   // avoid sample numbers

    const order = {
      number,
      placedAt: new Date().toISOString(),
      items: t.ids.map((id) => ({ id, name: CATALOG[id].name, sku: CATALOG[id].sku, img: CATALOG[id].img, qty: cart[id], price: CATALOG[id].price })),
      subtotal: t.subtotal, discount: t.discount, coupon: t.coupon, couponRate: t.couponRate, couponOff: t.couponOff, total: t.total,
      payment: { type: online ? "online" : "cod", method, paid: online },
      address: { ...addr, label: `${nameOf(addr)}${addr.title ? " (" + addr.title + ")" : ""}`, text: BOOK.format(addr) }
    };
    store.set("gb_last_order", order);
    orders.unshift(order);
    store.set("gb_orders", orders.slice(0, 50));
    store.remove("gb_cart");
    store.remove("gb_coupon");
    window.location.href = "order-confirmed.html";
  });
})();
