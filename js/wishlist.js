/* =========================================================
   GadgetBoX - Wishlist page
   - Renders the saved wishlist (localStorage "gb_wishlist": [id, ...])
     as product cards, using the shared catalog (js/catalog.js)
   - Each card: View Details, Add to cart, and a filled heart to remove it
   Runs before main.js, which binds Add to cart and the heart toggle
   (saving + toast); this file then removes the card from the grid.
   ========================================================= */
(function () {
  "use strict";

  const CATALOG = window.GB_CATALOG || {};
  const PRICING = window.GB_PRICING;
  const grid = document.getElementById("wlGrid");
  if (!grid) return;

  const emptyEl = document.getElementById("wlEmpty");
  const headEl = document.getElementById("wlHead");
  const countEl = document.getElementById("wlCount");

  const store = {
    get(key, fallback) {
      try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
      catch (e) { return fallback; }
    }
  };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // Only ids the catalog knows about
  const ids = store.get("gb_wishlist", []).filter((id) => CATALOG[id]);

  // List row: photo | name, code, price | actions.
  // data-wish-item lets main.js bind the heart (save + toast).
  function cardHTML(id) {
    const p = CATALOG[id];
    const name = p.name.replace(/ \(.*\)$/, "");
    return `
      <li class="wl-card" data-id="${id}" data-name="${esc(p.name)}" data-wish-item>
        <a href="product.html" class="wl-card__media" tabindex="-1" aria-hidden="true">
          <img src="assets/images/${p.img}" alt="" width="160" height="160">
        </a>
        <div class="wl-card__info">
          <h2 class="wl-card__name"><a href="product.html">${esc(name)}</a></h2>
          <p class="wl-card__sku"><span class="wl-card__sku-label">Product code: </span>${esc(p.sku)}</p>          <p class="wl-card__price"><span class="visually-hidden">Price </span>${PRICING.fmt(p.price)}</p>
        </div>
        <div class="wl-card__actions">
          <button type="button" class="btn btn--primary btn--sm" data-add-cart>Add to cart</button>
          <a href="product.html" class="btn btn--outline btn--sm">View Details</a>
        </div>
        <button type="button" class="wish-btn wl-card__heart" aria-pressed="true" aria-label="Remove ${esc(name)} from wishlist"></button>
      </li>`;
  }

  const remaining = () => grid.querySelectorAll(".wl-card:not(.is-removing)").length;
  function updateCount() {
    const n = remaining();
    countEl.textContent = n ? `(${n} item${n === 1 ? "" : "s"})` : "";
  }
  function updateState() {
    const n = remaining();
    updateCount();
    emptyEl.hidden = n > 0;
    headEl.hidden = n === 0;
    grid.hidden = n === 0;
  }

  grid.innerHTML = ids.map(cardHTML).join("");
  updateState();

  // main.js has already saved the change + shown the toast; take the card away
  grid.addEventListener("click", (e) => {
    const heart = e.target.closest(".wl-card__heart");
    if (!heart) return;
    const card = heart.closest(".wl-card");
    const next = card.nextElementSibling || card.previousElementSibling;
    card.classList.add("is-removing");
    updateCount();
    setTimeout(() => {
      card.remove();
      updateState();
      // keep keyboard users on the page
      const focusTo = next && next.isConnected ? next.querySelector(".wl-card__heart") : emptyEl.querySelector("a");
      if (focusTo && document.activeElement === document.body) focusTo.focus();
    }, 250);
  });
})();
