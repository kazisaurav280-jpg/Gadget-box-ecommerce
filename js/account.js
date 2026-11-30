/* =========================================================
   GadgetBoX — My Account page
   - Sections by URL hash: #profile, #orders, #addresses, #reviews
     Only the profile is built; the others show "Coming soon".
   - Desktop: menu + section side by side (default: profile).
     Phones: the menu is its own screen; a section opens with "Back".
   - Profile: sample user on first visit; name + email saved in
     localStorage "gb_profile". The password is never stored.
   - Upload / Remove picture: visual only for now.
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const layout = $("#accLayout");
  if (!layout) return;

  const SECTIONS = { profile: "Profile", orders: "My Orders", addresses: "Shipping Address", reviews: "Reviews" };
  const SAMPLE = { name: "Mahmudul Rahman", email: "mahmudul.rahman@example.com" };
  const phoneMQ = window.matchMedia("(max-width: 767px)");

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } }
  };

  /* ---------- Views ---------- */
  function current() {
    const h = location.hash.replace("#", "");
    return SECTIONS[h] ? h : null;
  }

  function render(focus) {
    const sec = current();
    // Phones with no section chosen: show the menu screen
    const view = !sec && phoneMQ.matches ? "menu" : (sec || "profile");
    layout.dataset.view = view === "menu" ? "menu" : "section";
    const active = view === "menu" ? null : view;

    $$(".acc-menu__item[data-section]").forEach((a) => {
      const on = a.dataset.section === active;
      a.classList.toggle("is-active", on);
      if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });

    $("#panel-profile").hidden = active !== "profile";
    $("#panel-orders").hidden = active !== "orders";
    if (active === "orders") renderOrders();
    $("#panel-addresses").hidden = active !== "addresses";
    if (active === "addresses") openAddresses();
    $("#panel-reviews").hidden = active !== "reviews";
    if (active === "reviews") renderReviews();
    const soon = $("#panel-soon");
    soon.hidden = !active || ["profile", "orders", "addresses", "reviews"].includes(active);
    if (!soon.hidden) $("#soonTitle").textContent = SECTIONS[active];

    $("#accCrumb").textContent = view === "menu" ? "My Account" : SECTIONS[active];
    document.title = (view === "menu" || active === "profile" ? "My Account" : SECTIONS[active]) + " — GadgetBoX";

    if (focus) {
      const target = view === "menu" ? $(".acc-menu__item")
        : active === "profile" ? $("#accName")
        : active === "orders" ? $("#ordersTitle")
        : active === "addresses" ? $("#addrTitle")
        : active === "reviews" ? $("#revTitle") : $("#soonTitle");
      if (target) { if (target.id === "soonTitle") target.setAttribute("tabindex", "-1"); target.focus({ preventScroll: true }); }
      if (phoneMQ.matches) window.scrollTo({ top: 0 });
    }
  }

  window.addEventListener("hashchange", () => render(true));
  phoneMQ.addEventListener("change", () => render(false));

  // Phone "Back": return to the menu screen
  $("#accBack").addEventListener("click", (e) => {
    e.preventDefault();
    history.pushState(null, "", location.pathname);
    render(true);
  });
  window.addEventListener("popstate", () => render(true));

  /* ---------- Profile ---------- */
  const form = $("#profileForm");
  const nameEl = $("#accName");
  const emailEl = $("#accEmail");
  const passEl = $("#accPassword");
  const statusEl = $("#accStatus");
  const avatar = $("#accAvatar");

  const initials = (name) => {
    const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "?";
    return ((parts[0][0] || "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
  };

  let profile = store.get("gb_profile", null);
  if (!profile || typeof profile !== "object") profile = { ...SAMPLE };
  nameEl.value = profile.name || "";
  emailEl.value = profile.email || "";
  avatar.textContent = initials(profile.name);
  nameEl.addEventListener("input", () => { avatar.textContent = initials(nameEl.value); });

  function setStatus(text, ok) {
    statusEl.textContent = text;
    statusEl.classList.toggle("is-ok", ok === true);
    statusEl.classList.toggle("is-error", ok === false);
  }

  form.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") === "true") e.target.removeAttribute("aria-invalid");
    if (statusEl.classList.contains("is-ok")) setStatus("", null);
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    [nameEl, emailEl, passEl].forEach((el) => el.removeAttribute("aria-invalid"));
    const name = nameEl.value.trim();
    const email = emailEl.value.trim();
    const pass = passEl.value;

    if (!name) { nameEl.setAttribute("aria-invalid", "true"); nameEl.focus(); setStatus("Please enter your user name.", false); return; }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) { emailEl.setAttribute("aria-invalid", "true"); emailEl.focus(); setStatus("Please enter a valid email address.", false); return; }
    if (pass && pass.length < 8) { passEl.setAttribute("aria-invalid", "true"); passEl.focus(); setStatus("Your new password must be at least 8 characters.", false); return; }

    profile = { name, email };
    store.set("gb_profile", profile);
    nameEl.value = name; emailEl.value = email;
    avatar.textContent = initials(name);
    passEl.value = "";        // never stored
    setStatus(pass ? "Changes saved. Your password was updated (demo: it isn't stored)." : "Changes saved.", true);
  });

  /* Show / hide password */
  const eye = $("#accEye");
  eye.addEventListener("click", () => {
    const show = passEl.type === "password";
    passEl.type = show ? "text" : "password";
    eye.setAttribute("aria-pressed", String(show));
    eye.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  /* ---------- My Orders ----------
     Real orders come from checkout ("gb_orders"). Sample orders are added
     so the list and tabs aren't empty in a demo; their dates are relative
     to today. Status is simulated from the order's age:
       placed today → Processing, 1–3 days → On the way, 4+ days → Delivered */
  const CATALOG = window.GB_CATALOG || {};
  const PRICING = window.GB_PRICING;
  const DAY = 86400000;
  const fmt = (n) => "BDT " + Math.round(n).toLocaleString("en-US");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let filter = "all";

  function sampleOrder(number, daysAgo, lines) {
    const placed = new Date(Date.now() - daysAgo * DAY);
    placed.setHours(11, 30, 0, 0);
    const cart = Object.fromEntries(lines);
    const t = PRICING ? PRICING.totals(cart, null) : { total: 0 };
    return {
      number, sample: true, placedAt: placed.toISOString(), total: t.total,
      items: lines.map(([id, qty]) => ({ id, qty, name: CATALOG[id].name, img: CATALOG[id].img, price: CATALOG[id].price }))
    };
  }
  const SAMPLES = [
    sampleOrder("73262", 2, [["p3", 1], ["p2", 1]]),
    sampleOrder("73263", 1, [["p4", 1]]),
    sampleOrder("73198", 12, [["p5", 1], ["p8", 2]]),
    sampleOrder("72914", 20, [["p6", 1], ["p2", 1]])
  ];

  function statusOf(order) {
    const start = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x.getTime(); };
    const days = Math.round((start(Date.now()) - start(order.placedAt)) / DAY);
    if (days >= 4) return { key: "delivered", label: "Delivered" };
    if (days >= 1) return { key: "pending", label: "On the way" };
    return { key: "pending", label: "Processing" };
  }

  const dateFmt = (iso) => {
    const d = new Date(iso);
    return `${d.toLocaleDateString("en-GB", { weekday: "short" })}, ${d.getDate()} ${d.toLocaleDateString("en-GB", { month: "short" })}, ${d.getFullYear()}`;
  };

  function allOrders() {
    const real = store.get("gb_orders", []);
    const list = (Array.isArray(real) ? real : []).filter((o) => o && Array.isArray(o.items) && o.items.length);
    return list.concat(SAMPLES).sort((a, b) => new Date(b.placedAt) - new Date(a.placedAt));
  }

  function renderOrders() {
    const listEl = $("#ordersList");
    const orders = allOrders().map((o) => ({ ...o, status: statusOf(o) }))
      .filter((o) => filter === "all" || o.status.key === filter);

    if (!orders.length) {
      const what = filter === "delivered" ? "delivered" : "pending";
      listEl.innerHTML = `<div class="acc-orders__empty"><p>No ${what} orders right now.</p><a href="shop.html" class="btn btn--primary">Continue shopping</a></div>`;
      return;
    }

    listEl.innerHTML = orders.map((o) => {
      const count = o.items.length;
      return `
        <article class="order-card" aria-labelledby="order-${esc(o.number)}">
          <header class="order-card__head">
            <h3 class="order-card__number" id="order-${esc(o.number)}">Order #: ${esc(o.number)}</h3>
            <span class="order-card__count">${count} ${count === 1 ? "Product" : "Products"}</span>
          </header>
          <div class="order-card__body">
            <dl class="order-card__info">
              <div><dt>Status :</dt><dd class="order-status order-status--${o.status.label === "Processing" ? "processing" : o.status.key}">${o.status.label}</dd></div>
              <div><dt>Date of order :</dt><dd>${dateFmt(o.placedAt)}</dd></div>
              <div class="order-card__total"><dt>Total :</dt><dd>${fmt(o.total)}</dd></div>
            </dl>
            <ul class="order-card__items">
              ${o.items.map((it) => `
                <li class="order-item">
                  <img src="assets/images/${esc(it.img)}" alt="" width="100" height="100" loading="lazy">
                  <div class="order-item__text">
                    <p class="order-item__name">${esc(it.name)}</p>
                    <p class="order-item__meta">Quantity : <span>${it.qty}</span></p>
                    <p class="order-item__meta">${fmt(it.price * it.qty)}</p>
                  </div>
                </li>`).join("")}
            </ul>
          </div>
        </article>`;
    }).join("");
  }

  const tabs = $$(".acc-orders__tabs [role=tab]");
  function selectFilter(tab, focus) {
    filter = tab.dataset.filter;
    tabs.forEach((t) => { const on = t === tab; t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1; });
    if (focus) tab.focus();
    renderOrders();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectFilter(tab));
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      selectFilter(tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length], true);
    });
  });

  /* ---------- Shipping Address ----------
     Shared address book with checkout (js/addresses.js).
     The selected card is the default delivery address (checkout
     preselects it); selecting a card also loads it into the form. */
  const BOOK = window.GB_ADDRESSES;
  const cardsEl = $("#addrCards");
  const addBtn = $("#addrAdd");
  const addrForm = $("#addrForm");
  const addrStatus = $("#addrStatus");
  const delBtn = $("#addrDelete");
  const f = {
    title: $("#addrTitleInput"), country: $("#addrCountry"), city: $("#addrCity"),
    postal: $("#addrPostal"), street: $("#addrStreet")
  };
  f.country.innerHTML = BOOK.COUNTRIES.map((c) => `<option>${esc(c)}</option>`).join("");

  let book = [];
  let editingId = null;      // address id, or "new"

  function setAddrStatus(text, ok) {
    addrStatus.textContent = text;
    addrStatus.classList.toggle("is-ok", ok === true);
    addrStatus.classList.toggle("is-error", ok === false);
  }

  function fillForm(a) {
    f.title.value = a ? a.title : "";
    f.country.value = a && BOOK.COUNTRIES.includes(a.country) ? a.country : "Bangladesh";
    f.city.value = a ? a.city : "";
    f.postal.value = a ? a.postal : "";
    f.street.value = a ? a.street : "";
    Object.values(f).forEach((el) => el.removeAttribute("aria-invalid"));
  }

  function renderCards() {
    const def = BOOK.defaultId(book);
    cardsEl.innerHTML = book.map((a, i) => `
      <label class="addr-card${a.id === editingId ? " is-editing" : ""}">
        <span class="addr-card__text">
          <span class="addr-card__name">Address ${i + 1}</span>
          <span class="addr-card__title">${esc(a.title || "—")}</span>
        </span>
        <input type="radio" name="defaultAddress" value="${a.id}"${a.id === def ? " checked" : ""}>
      </label>`).join("");
    const isNew = editingId === "new";
    addBtn.classList.toggle("is-editing", isNew);
    addBtn.setAttribute("aria-pressed", String(isNew));
    delBtn.hidden = isNew || book.length < 2;
    $("#addrFormTitle").textContent = isNew ? "New address" : "Edit address";
  }

  function openAddresses() {
    book = BOOK.list();
    if (!editingId || (editingId !== "new" && !book.some((a) => a.id === editingId))) editingId = BOOK.defaultId(book);
    fillForm(editingId === "new" ? null : book.find((a) => a.id === editingId));
    setAddrStatus("", null);
    renderCards();
  }

  cardsEl.addEventListener("change", (e) => {
    if (e.target.name !== "defaultAddress") return;
    editingId = e.target.value;
    BOOK.setDefault(editingId);
    fillForm(book.find((a) => a.id === editingId));
    setAddrStatus("", null);
    renderCards();
    const r = $(`input[value="${editingId}"]`, cardsEl); if (r) r.focus();
  });

  addBtn.addEventListener("click", () => {
    editingId = "new";
    fillForm(null);
    setAddrStatus("", null);
    renderCards();
    f.title.focus();
  });

  addrForm.addEventListener("input", (e) => {
    if (e.target.getAttribute("aria-invalid") === "true") e.target.removeAttribute("aria-invalid");
    if (addrStatus.classList.contains("is-ok")) setAddrStatus("", null);
  });

  addrForm.addEventListener("submit", (e) => {
    e.preventDefault();
    Object.values(f).forEach((el) => el.removeAttribute("aria-invalid"));
    const data = {
      title: f.title.value.trim(), country: f.country.value, city: f.city.value.trim(),
      postal: f.postal.value.trim(), street: f.street.value.trim()
    };
    const problem = BOOK.validate(data);
    if (problem) {
      f[problem.field].setAttribute("aria-invalid", "true");
      f[problem.field].focus();
      setAddrStatus(problem.message, false);
      return;
    }
    if (editingId === "new") {
      const id = BOOK.newId();
      book.push({ id, ...data, title: data.title || "Other" });
      editingId = id;
      BOOK.setDefault(id);
      setAddrStatus("New address added and set as your default delivery address.", true);
    } else {
      book = book.map((a) => (a.id === editingId ? { ...a, ...data } : a));
      setAddrStatus("Address saved.", true);
    }
    BOOK.save(book);
    fillForm(book.find((a) => a.id === editingId));
    renderCards();
  });

  delBtn.addEventListener("click", () => {
    const i = book.findIndex((a) => a.id === editingId);
    if (i < 0 || book.length < 2) return;
    const a = book[i];
    if (!window.confirm(`Delete Address ${i + 1}${a.title ? " (" + a.title + ")" : ""}? This can't be undone.`)) return;
    const wasDefault = BOOK.defaultId(book) === a.id;
    book.splice(i, 1);
    BOOK.save(book);
    if (wasDefault) BOOK.setDefault(book[0].id);
    editingId = BOOK.defaultId(book);
    fillForm(book.find((x) => x.id === editingId));
    renderCards();
    setAddrStatus("Address deleted.", true);
    const r = $('input[name="defaultAddress"]:checked', cardsEl); if (r) r.focus();
  });

  /* ---------- Reviews ----------
     My Reviews: the shopper's reviews ("gb_reviews"; 3 samples are added on
     the first visit). Pending Reviews: products from delivered orders that
     haven't been reviewed yet. Reviews can be written, edited and deleted. */
  const REV_KEY = "gb_reviews";
  const REVIEW_PHOTOS = ["review-watch-1.png", "review-watch-2.png", "review-watch-3.png", "review-watch-4.png"];
  let revTab = "mine";
  let revEditing = null;     // review id, or "new:<productId>"

  function loadReviews() {
    let list = store.get(REV_KEY, null);
    if (!Array.isArray(list)) {
      const ago = (d) => new Date(Date.now() - d * DAY).toISOString();
      list = [
        { id: "r1", productId: "p5", rating: 5, date: ago(9), photos: REVIEW_PHOTOS,
          text: "The always-on display is bright enough to read outdoors, and the battery easily lasts four days with workout tracking on. Sleep tracking is surprisingly accurate and the mesh strap feels premium." },
        { id: "r2", productId: "p4", rating: 5, date: ago(25),
          text: "Deep bass without drowning out vocals, and they stay comfortable through a full workday. Pairing with my phone and laptop is quick, and one charge lasted the whole week." },
        { id: "r3", productId: "p8", rating: 4, date: ago(10),
          text: "Small, light and the case fits in any pocket. Calls and music sound clear. I'd like a little more bass, but for the price they're great." }
      ];
      store.set(REV_KEY, list);
    }
    return list.filter((r) => r && CATALOG[r.productId]);
  }
  const saveReviews = (list) => store.set(REV_KEY, list);

  const longDate = (iso) => new Date(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  const starsHTML = (n) => `<span class="rev-stars" role="img" aria-label="${n} out of 5 stars">${
    [1, 2, 3, 4, 5].map((i) => `<img src="assets/icons/review-star.svg" width="20" height="20" alt=""${i > n ? ' class="is-off"' : ""}>`).join("")}</span>`;

  function pendingProducts(reviews) {
    const reviewed = new Set(reviews.map((r) => r.productId));
    const seen = new Set();
    const out = [];
    allOrders().forEach((o) => {
      if (statusOf(o).key !== "delivered") return;
      o.items.forEach((it) => {
        if (!CATALOG[it.id] || reviewed.has(it.id) || seen.has(it.id)) return;
        seen.add(it.id);
        out.push({ productId: it.id, order: o.number, delivered: new Date(new Date(o.placedAt).getTime() + 4 * DAY).toISOString() });
      });
    });
    return out;
  }

  function productHTML(id) {
    const p = CATALOG[id];
    return `
      <div class="rev-product">
        <img src="assets/images/${esc(p.img)}" alt="" width="100" height="100" loading="lazy">
        <div class="rev-product__text">
          <p class="rev-product__name">${esc(p.name)}</p>
          <p class="rev-product__price">${fmt(p.price)}</p>
        </div>
      </div>`;
  }

  function formHTML(key, review) {
    const rating = review ? review.rating : 0;
    const name = esc(CATALOG[review ? review.productId : key.slice(4)].name);
    return `
      <form class="rev-form" data-key="${esc(key)}" novalidate>
        <fieldset class="rev-form__stars">
          <legend>Your rating for ${name}</legend>
          <div class="rev-form__star-row">
            ${[1, 2, 3, 4, 5].map((i) => `
              <label><input type="radio" name="rating" value="${i}"${i === rating ? " checked" : ""}>
                <img src="assets/icons/review-star.svg" width="28" height="28" alt=""><span class="visually-hidden">${i} star${i > 1 ? "s" : ""}</span></label>`).join("")}
          </div>
        </fieldset>
        <label class="rev-form__label" for="rev-text-${esc(key)}">Your review</label>
        <textarea id="rev-text-${esc(key)}" name="text" maxlength="600" placeholder="What did you like or dislike? How are you using it?">${review ? esc(review.text) : ""}</textarea>
        <p class="rev-form__error" aria-live="polite"></p>
        <div class="rev-form__actions">
          <button type="submit" class="co-btn co-btn--place co-btn--sm">${review ? "Save changes" : "Submit review"}</button>
          <button type="button" class="co-btn co-btn--back co-btn--sm" data-rev-cancel>Cancel</button>
        </div>
      </form>`;
  }

  function setRevStatus(text) { $("#revStatus").textContent = text; }

  function renderReviews(focusSel) {
    const reviews = loadReviews();
    const listEl = $("#revList");
    $$(".acc-rev__tabs [role=tab]").forEach((t) => {
      const on = t.dataset.rtab === revTab;
      t.setAttribute("aria-selected", String(on)); t.tabIndex = on ? 0 : -1;
    });

    if (revTab === "mine") {
      const sorted = reviews.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
      listEl.innerHTML = sorted.length ? sorted.map((r) => `
        <li class="rev-item" data-id="${esc(r.id)}">
          ${productHTML(r.productId)}
          <div class="rev-body">
            ${revEditing === r.id ? formHTML(r.id, r) : `
              <div class="rev-body__top">${starsHTML(r.rating)}<time datetime="${esc(r.date)}">${longDate(r.date)}</time></div>
              <p class="rev-body__text">${esc(r.text)}</p>
              ${Array.isArray(r.photos) && r.photos.length ? `<div class="rev-photos">${r.photos.map((ph, i) => `<img src="assets/images/${esc(ph)}" width="73" height="66" alt="Customer photo ${i + 1} of ${esc(CATALOG[r.productId].name)}" loading="lazy">`).join("")}</div>` : ""}
              <div class="rev-body__actions">
                <button type="button" data-rev-edit="${esc(r.id)}">Edit<span class="visually-hidden"> review of ${esc(CATALOG[r.productId].name)}</span></button>
                <button type="button" class="rev-delete" data-rev-delete="${esc(r.id)}">Delete<span class="visually-hidden"> review of ${esc(CATALOG[r.productId].name)}</span></button>
              </div>`}
          </div>
        </li>`).join("") : `<li class="acc-orders__empty"><p>You haven't written any reviews yet.</p></li>`;
    } else {
      const pending = pendingProducts(reviews);
      listEl.innerHTML = pending.length ? pending.map((p) => {
        const key = "new:" + p.productId;
        return `
          <li class="rev-item rev-item--pending" data-product="${esc(p.productId)}">
            ${productHTML(p.productId)}
            <div class="rev-body">
              ${revEditing === key ? formHTML(key, null) : `
                <p class="rev-body__meta">Delivered ${longDate(p.delivered)} · Order #${esc(p.order)}</p>
                <p class="rev-body__text">How do you like it? Your review helps other shoppers.</p>
                <div><button type="button" class="btn btn--outline btn--sm rev-write" data-rev-write="${esc(p.productId)}">Write a review</button></div>`}
            </div>
          </li>`;
      }).join("") : `<li class="acc-orders__empty"><p>Nothing to review right now. Products from delivered orders will show up here.</p><a href="shop.html" class="btn btn--primary">Continue shopping</a></li>`;
    }
    if (focusSel) { const el = $(focusSel, listEl); if (el) el.focus(); }
  }

  $$(".acc-rev__tabs [role=tab]").forEach((tab, i, all) => {
    tab.addEventListener("click", () => { revTab = tab.dataset.rtab; revEditing = null; setRevStatus(""); renderReviews(); });
    tab.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      const next = all[(i + 1) % all.length];
      next.click(); next.focus();
    });
  });

  $("#revList").addEventListener("click", (e) => {
    const write = e.target.closest("[data-rev-write]");
    if (write) { revEditing = "new:" + write.dataset.revWrite; setRevStatus(""); renderReviews(".rev-form input[name=rating]"); return; }
    const edit = e.target.closest("[data-rev-edit]");
    if (edit) { revEditing = edit.dataset.revEdit; setRevStatus(""); renderReviews(".rev-form input[name=rating]:checked"); return; }
    if (e.target.closest("[data-rev-cancel]")) {
      const key = revEditing; revEditing = null; renderReviews();
      const back = key && key.startsWith("new:") ? `[data-rev-write="${key.slice(4)}"]` : `[data-rev-edit="${key}"]`;
      const el = $(back, $("#revList")); if (el) el.focus();
      return;
    }
    const del = e.target.closest("[data-rev-delete]");
    if (del) {
      const reviews = loadReviews();
      const r = reviews.find((x) => x.id === del.dataset.revDelete);
      if (!r || !window.confirm(`Delete your review of ${CATALOG[r.productId].name}? This can't be undone.`)) return;
      saveReviews(reviews.filter((x) => x.id !== r.id));
      renderReviews();
      setRevStatus("Review deleted.");
    }
  });

  $("#revList").addEventListener("submit", (e) => {
    const formEl = e.target.closest(".rev-form");
    if (!formEl) return;
    e.preventDefault();
    const key = formEl.dataset.key;
    const rating = Number((formEl.querySelector("input[name=rating]:checked") || {}).value || 0);
    const text = formEl.querySelector("textarea").value.trim();
    const err = formEl.querySelector(".rev-form__error");
    if (!rating) { err.textContent = "Please choose a star rating."; formEl.querySelector("input[name=rating]").focus(); return; }
    if (text.length < 10) { err.textContent = "Please write at least a few words (10+ characters)."; formEl.querySelector("textarea").focus(); return; }

    const reviews = loadReviews();
    if (key.startsWith("new:")) {
      reviews.push({ id: "r" + Date.now().toString(36), productId: key.slice(4), rating, text, date: new Date().toISOString() });
      saveReviews(reviews);
      revEditing = null;
      renderReviews();
      setRevStatus(`Thanks! Your review of ${CATALOG[key.slice(4)].name} is now in My Reviews.`);
    } else {
      saveReviews(reviews.map((r) => (r.id === key ? { ...r, rating, text } : r)));
      revEditing = null;
      renderReviews(`[data-rev-edit="${key}"]`);
      setRevStatus("Review updated.");
    }
  });

  render(false);
})();
