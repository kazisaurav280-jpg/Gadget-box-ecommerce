/* =========================================================
   GadgetBoX — Homepage interactions (vanilla JS)
   - Mobile menu
   - Hero slider (autoplay, dots, swipe, keyboard)
   - Horizontal carousels (Hot Deals, Category)
   - Live deal countdowns
   - Cart counter + wishlist (persisted in localStorage)
   - Search + category filter for Featured Products
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Safe storage (artifacts / private mode can throw) ---------- */
  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ }
    }
  };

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

  /* =========================================================
     MOBILE MENU
     ========================================================= */
  const menuToggle = $("#menuToggle");
  const mobileMenu = $("#mobileMenu");
  if (menuToggle && mobileMenu) {
    const setMenu = (open) => {
      menuToggle.setAttribute("aria-expanded", String(open));
      menuToggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
      mobileMenu.hidden = !open;
    };
    menuToggle.addEventListener("click", () => setMenu(menuToggle.getAttribute("aria-expanded") !== "true"));
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
    window.matchMedia("(min-width: 1101px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });
  }

  /* =========================================================
     COMPACT HEADER ON SCROLL (styles only apply on desktop)
     Two thresholds so it doesn't flicker near the top.
     ========================================================= */
  const siteHeader = $(".site-header");
  if (siteHeader) {
    let compact = false;
    const update = () => {
      const y = window.scrollY;
      const next = compact ? y > 20 : y > 80;
      if (next !== compact) { compact = next; siteHeader.classList.toggle("is-scrolled", compact); }
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  /* =========================================================
     HERO SLIDER
     ========================================================= */
  // Peek carousel: the active banner sits in the centre, its neighbours peek in at the sides.
  // The real slides are cloned once so there is always a banner on both sides; each slide
  // gets --o (its offset from the centre: -1 left peek, 0 centre, 1 right peek, ±2+ off-screen).
  const slider = $("#heroSlider");
  if (slider) {
    const track = $(".hero__track", slider);
    const real = $$(".hero__slide", track);
    const count = real.length;
    const dots = $$(".hero__dots button", slider);
    // Clone the set (twice when there are only 2 banners) so slides can wrap off-screen
    const copies = count < 3 ? 2 : 1;
    for (let c = 0; c < copies; c++) {
      real.forEach((s) => {
        const clone = s.cloneNode(true);
        clone.classList.remove("is-active");
        clone.setAttribute("aria-hidden", "true");
        clone.removeAttribute("aria-label");
        clone.removeAttribute("aria-roledescription");
        $$("img", clone).forEach((img) => { img.alt = ""; });
        clone.dataset.clone = "";
        track.appendChild(clone);
      });
    }
    const slides = $$(".hero__slide", track);
    const total = slides.length;
    const half = Math.floor(total / 2);
    let pos = 0;              // position in the full (cloned) list
    let index = 0;            // which real banner is showing
    let timer = null;
    const DELAY = 2000;   // auto-advance every 2 seconds (keeps going on hover)

    const mod = (a, m) => ((a % m) + m) % m;
    // offset of slide n from the centre, wrapped into (-half, half]
    const offsetOf = (n) => { const o = mod(n - pos, total); return o > half ? o - total : o; };

    const layout = (animate) => {
      slides.forEach((s, n) => {
        const o = offsetOf(n);
        const prev = Number(s.style.getPropertyValue("--o") || o);
        // Slides that wrap from one side to the other jump there instantly (they're off-screen)
        const jump = !animate || Math.abs(o - prev) > 1;
        if (jump) s.classList.add("no-anim");
        s.style.setProperty("--o", o);
        if (jump) { void s.offsetWidth; s.classList.remove("no-anim"); }
        s.classList.toggle("is-active", o === 0);
        if (Math.abs(o) === 1) s.dataset.peek = o; else delete s.dataset.peek;
        if (!("clone" in s.dataset)) s.setAttribute("aria-hidden", String(o !== 0));
      });
      dots.forEach((d, n) => d.setAttribute("aria-selected", String(n === index)));
    };

    // Move by whole steps (+1 = next banner slides in from the right)
    const step = (dir) => { pos = mod(pos + dir, total); index = pos % count; layout(true); };
    // Jump to real banner i the shortest way round, one step at a time
    // (so slides that wrap around always do it off-screen)
    const go = (i) => {
      let d = mod(i - index, count);
      if (d > count / 2) d -= count;
      for (let k = 0; k < Math.abs(d); k++) step(Math.sign(d));
    };
    layout(false);

    // Click a peeking banner to bring it to the centre
    track.addEventListener("click", (e) => {
      const s = e.target.closest(".hero__slide[data-peek]");
      if (s) { step(Number(s.dataset.peek)); play(); }
    });
    const play = () => { if (!reduceMotion) { stop(); timer = setInterval(() => step(1), DELAY); } };
    const stop = () => { clearInterval(timer); timer = null; };

    dots.forEach((dot, n) => dot.addEventListener("click", () => { go(n); play(); }));
    // No pause on hover or mouse clicks; only pause while a keyboard user is on the dots
    slider.addEventListener("focusin", (e) => { if (e.target.matches(":focus-visible")) stop(); });
    slider.addEventListener("focusout", play);
    slider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { step(1); dots[index].focus(); }
      if (e.key === "ArrowLeft") { step(-1); dots[index].focus(); }
    });

    // Touch swipe
    let startX = null;
    slider.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; stop(); }, { passive: true });
    slider.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) step(dx < 0 ? 1 : -1);
      startX = null; play();
    });

    document.addEventListener("visibilitychange", () => (document.hidden ? stop() : play()));
    play();
  }

  /* =========================================================
     CAROUSEL ARROWS (Hot Deals, Category)
     ========================================================= */
  // Scrollable tracks scroll one card and wrap at the ends.
  // Tracks with nothing to scroll (e.g. the 4-card Category grid) rotate their cards instead.
  $$("[data-scroll]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const track = $(btn.dataset.scroll);
      if (!track) return;
      const dir = Number(btn.dataset.dir);
      const max = track.scrollWidth - track.clientWidth;
      const behavior = reduceMotion ? "auto" : "smooth";

      if (max <= 2) {
        const items = Array.from(track.children);
        if (items.length < 2 || track.dataset.animating === "true") return;
        const rotate = () => {
          if (dir > 0) track.appendChild(items[0]);
          else track.insertBefore(items[items.length - 1], items[0]);
        };
        // Reduced motion (or no Web Animations support): just swap
        if (reduceMotion || typeof track.animate !== "function") { rotate(); return; }

        // Slide the grid out in the arrow's direction, reorder, slide back in from the other side.
        // Steps are timed with setTimeout (not animation events) so the arrows can never get stuck,
        // even if the browser pauses animations, e.g. in a background tab.
        // No fade: the grid slides fully out of view (the sides are clipped), then the new order
        // slides in from the opposite side.
        const OUT = 220, IN = 300;
        const shift = 105 * (dir > 0 ? 1 : -1);   // % of the grid's width (a little extra clears the gap)
        track.dataset.animating = "true";
        const out = track.animate(
          [{ transform: "translateX(0)" }, { transform: `translateX(${-shift}%)` }],
          { duration: OUT, easing: "cubic-bezier(.4, 0, 1, 1)", fill: "forwards" }
        );
        setTimeout(() => {
          rotate();
          const back = track.animate(
            [{ transform: `translateX(${shift}%)` }, { transform: "translateX(0)" }],
            { duration: IN, easing: "cubic-bezier(0, 0, .2, 1)" }
          );
          out.cancel();
          setTimeout(() => { back.cancel(); track.dataset.animating = "false"; }, IN + 20);
        }, OUT);
        return;
      }

      if (dir > 0 && track.scrollLeft >= max - 2) return track.scrollTo({ left: 0, behavior });
      if (dir < 0 && track.scrollLeft <= 2) return track.scrollTo({ left: max, behavior });
      const first = track.firstElementChild;
      const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
      const step = first ? first.getBoundingClientRect().width + gap : track.clientWidth;
      track.scrollBy({ left: step * dir, behavior });
    });
  });

  /* =========================================================
     DEAL COUNTDOWNS
     Each card's data-ends="D:H:M" is the time left when first visited.
     The end time is saved so it keeps counting across reloads.
     ========================================================= */
  const dealCards = $$(".deal-card[data-ends]");
  const savedEnds = store.get("gb_deal_ends", {});
  const pad = (n) => String(n).padStart(2, "0");

  dealCards.forEach((card) => {
    const id = card.dataset.id;
    if (!savedEnds[id] || savedEnds[id] < Date.now()) {
      const [d, h, m] = card.dataset.ends.split(":").map(Number);
      savedEnds[id] = Date.now() + ((d * 24 + h) * 60 + m) * 60000 + 59000;
    }
  });
  store.set("gb_deal_ends", savedEnds);

  function tick() {
    const now = Date.now();
    dealCards.forEach((card) => {
      const left = Math.max(0, savedEnds[card.dataset.id] - now);
      const totalMin = Math.floor(left / 60000);
      const d = Math.floor(totalMin / 1440);
      const h = Math.floor((totalMin % 1440) / 60);
      const m = totalMin % 60;
      const boxes = { d: pad(d), h: pad(h), m: pad(m) };
      $$(".countdown__box", card).forEach((box) => {
        const v = boxes[box.dataset.unit];
        if (box.textContent !== v) box.textContent = v;
      });
      const cd = $(".countdown", card);
      cd.setAttribute("aria-label", `Deal ends in ${d} days, ${h} hours, ${m} minutes`);
      cd.classList.toggle("is-ended", left === 0);
    });
  }
  if (dealCards.length) { tick(); setInterval(tick, 1000); }

  /* =========================================================
     CART + WISHLIST
     ========================================================= */
  const cartCountEl = $("#cartCount");
  const cartBtn = $("#cartBtn");
  let cart = store.get("gb_cart", {});

  function cartTotal() { return Object.values(cart).reduce((a, b) => a + b, 0); }
  function renderCart(bump) {
    const total = cartTotal();
    if (cartCountEl) {
      cartCountEl.textContent = total > 99 ? "99+" : String(total);
      cartCountEl.dataset.empty = String(total === 0);
      if (bump) {
        cartCountEl.classList.add("is-bump");
        setTimeout(() => cartCountEl.classList.remove("is-bump"), 200);
      }
    }
    if (cartBtn) cartBtn.setAttribute("aria-label", `Cart, ${total} item${total === 1 ? "" : "s"}`);
  }

  document.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-cart]");
    if (!addBtn) return;
    const item = addBtn.closest("[data-id]");
    if (!item) return;
    const id = item.dataset.id;
    cart[id] = (cart[id] || 0) + 1;
    store.set("gb_cart", cart);
    renderCart(true);
    toast(`<strong>${item.dataset.name}</strong> added to cart`);
  });
  renderCart(false);
  // The Cart page (cart.js) edits the saved cart directly: reload and refresh the count
  document.addEventListener("gb:cart-change", () => { cart = store.get("gb_cart", {}); renderCart(true); });

  let wishlist = new Set(store.get("gb_wishlist", []));
  $$(".product-card, [data-wish-item]").forEach((card) => {
    const btn = $(".wish-btn", card);
    if (!btn) return;
    const id = card.dataset.id;
    const name = card.dataset.name.replace(/ \(.*\)$/, "");   // drop "(color)" suffix
    const sync = () => {
      const on = wishlist.has(id);
      btn.setAttribute("aria-pressed", String(on));
      btn.setAttribute("aria-label", `${on ? "Remove" : "Add"} ${name} ${on ? "from" : "to"} wishlist`);
    };
    btn.addEventListener("click", () => {
      if (wishlist.has(id)) { wishlist.delete(id); toast(`Removed <strong>${name}</strong> from wishlist`); }
      else { wishlist.add(id); toast(`Saved <strong>${name}</strong> to wishlist`); }
      store.set("gb_wishlist", [...wishlist]);
      sync();
    });
    sync();
  });

  /* =========================================================
     SEARCH + CATEGORY FILTER (Featured Products)
     ========================================================= */
  const grid = $("#productGrid");
  if (!grid) {                      // Shop page: shop.js owns search + filtering
    const yearEl = $("#year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
    return;
  }
  const products = $$(".product-card", grid);
  const searchForm = $("#searchForm");
  const searchInput = $("#searchInput");
  const stripBtns = $$("#catStrip a");   // links to shop.html?cat=… (used here for labels only)
  const statusEl = $("#filterStatus");
  const emptyEl = $("#emptyState");
  const featured = $("#featured");
  let activeCat = null;

  const catLabel = (cat) => {
    const b = stripBtns.find((x) => x.dataset.cat === cat);
    return b ? b.textContent.trim() : cat;
  };

  function applyFilter() {
    const q = (searchInput ? searchInput.value : "").trim().toLowerCase();
    let shown = 0;
    products.forEach((card) => {
      const matchQ = !q || card.dataset.name.toLowerCase().includes(q) || card.dataset.cats.includes(q);
      const matchC = !activeCat || card.dataset.cats.split(" ").includes(activeCat);
      const visible = matchQ && matchC;
      card.hidden = !visible;
      if (visible) shown++;
    });


    const filtering = Boolean(q || activeCat);
    if (emptyEl) emptyEl.hidden = shown !== 0;
    if (statusEl) {
      statusEl.hidden = !filtering;
      if (filtering) {
        const parts = [];
        if (activeCat) parts.push(`in “${catLabel(activeCat)}”`);
        if (q) parts.push(`matching “${escapeHtml(q)}”`);
        statusEl.innerHTML = `Showing ${shown} product${shown === 1 ? "" : "s"} ${parts.join(" ")}.<button type="button" id="clearFilter">Clear filter</button>`;
      }
    }
  }

  function clearFilter() {
    activeCat = null;
    if (searchInput) searchInput.value = "";
    applyFilter();
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function scrollToFeatured() {
    if (!featured) return;
    const headerH = ($(".site-header") || {}).offsetHeight || 0;
    const y = featured.getBoundingClientRect().top + window.scrollY - headerH - 8;
    window.scrollTo({ top: y, behavior: reduceMotion ? "auto" : "smooth" });
  }

  // Category cards filter the grid too
  $$(".cat-card[data-cat]").forEach((card) => {
    card.addEventListener("click", (e) => {
      e.preventDefault();
      activeCat = card.dataset.cat;
      applyFilter();
      scrollToFeatured();
    });
  });

  if (searchInput) {
    let debounce;
    searchInput.addEventListener("input", () => { clearTimeout(debounce); debounce = setTimeout(applyFilter, 150); });
  }
  if (searchForm) {
    searchForm.addEventListener("submit", (e) => { e.preventDefault(); applyFilter(); scrollToFeatured(); });
  }
  document.addEventListener("click", (e) => { if (e.target.id === "clearFilter") clearFilter(); });

  const allBtn = $("#allProductsBtn");
  if (allBtn) allBtn.addEventListener("click", clearFilter);

  /* ---------- Coupon button ---------- */
  const couponBtn = $("#couponBtn");
  if (couponBtn) {
    couponBtn.addEventListener("click", async () => {
      const code = "BEAT20";
      try { await navigator.clipboard.writeText(code); toast(`Coupon <strong>${code}</strong> copied to clipboard`); }
      catch (e) { toast(`Your coupon code: <strong>${code}</strong>`); }
    });
  }

  /* ---------- Footer year ---------- */
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();
})();
