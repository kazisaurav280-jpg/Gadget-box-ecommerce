/* =========================================================
   GadgetBoX — Product details page
   - Image slider with dots + "1 / N" counter (built from the slides in the HTML)
   - Description / Reviews tabs
   - Color swatches (selected color is included in the cart toast)
   Runs before main.js (main.js handles cart, wishlist and the Related carousel).
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Image slider ---------- */
  const slider = $("#pdSlider");
  if (slider) {
    const slides = $$(".pd-slider__slide", slider);
    const dotsWrap = $(".pd-slider__dots", slider);
    const currentEl = $("[data-current]", slider);
    const totalEl = $("[data-total]", slider);
    let index = 0;

    slides.forEach((s, n) => {
      s.setAttribute("aria-roledescription", "slide");
      const dot = document.createElement("button");
      dot.type = "button";
      dot.setAttribute("role", "tab");
      dot.setAttribute("aria-label", `Photo ${n + 1} of ${slides.length}`);
      dot.addEventListener("click", () => go(n));
      dotsWrap.appendChild(dot);
    });
    const dots = $$("button", dotsWrap);
    totalEl.textContent = slides.length;
    slider.classList.toggle("is-single", slides.length < 2);

    function go(i) {
      index = (i + slides.length) % slides.length;
      slides.forEach((s, n) => {
        const on = n === index;
        s.classList.toggle("is-active", on);
        s.setAttribute("aria-hidden", String(!on));
      });
      dots.forEach((d, n) => {
        d.setAttribute("aria-selected", String(n === index));
        d.tabIndex = n === index ? 0 : -1;
      });
      currentEl.textContent = index + 1;
    }

    $$("[data-slide]", slider).forEach((btn) =>
      btn.addEventListener("click", () => go(index + Number(btn.dataset.slide))));

    slider.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { go(index + 1); if (dotsWrap.contains(document.activeElement)) dots[index].focus(); }
      if (e.key === "ArrowLeft") { go(index - 1); if (dotsWrap.contains(document.activeElement)) dots[index].focus(); }
    });

    let startX = null;
    slider.addEventListener("touchstart", (e) => { startX = e.touches[0].clientX; }, { passive: true });
    slider.addEventListener("touchend", (e) => {
      if (startX === null) return;
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 40) go(index + (dx < 0 ? 1 : -1));
      startX = null;
    });

    go(0);
  }

  /* ---------- Tabs ---------- */
  const tabs = $$('.pd-tabs [role="tab"]');
  function selectTab(tab, focus) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      $("#" + t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
  }
  tabs.forEach((tab, i) => {
    tab.addEventListener("click", () => selectTab(tab));
    tab.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        selectTab(tabs[(i + (e.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length], true);
      }
    });
  });

  // "20 Reviews" link opens the Reviews tab
  const reviewsTab = $("#tab-reviews");
  $$("[data-goto-reviews]").forEach((a) => a.addEventListener("click", (e) => {
    e.preventDefault();
    selectTab(reviewsTab);
    const mobile = window.matchMedia("(max-width: 767px)").matches;
    const panel = $("#panel-reviews");
    if (mobile && panel.classList.contains("is-collapsed")) $(".pd-acc__head button", panel).click();
    const target = mobile ? panel : $("#pdTabs");
    const headerH = ($(".site-header") || {}).offsetHeight || 0;
    const y = target.getBoundingClientRect().top + window.scrollY - headerH - (mobile ? 0 : 16);
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: y, behavior: smooth ? "smooth" : "auto" });
    (mobile ? $(".pd-acc__head button", panel) : reviewsTab).focus({ preventScroll: true });
  }));

  /* ---------- Mobile: Description / Specifications / Reviews accordions ---------- */
  $$(".pd-acc__head button").forEach((btn) => {
    btn.addEventListener("click", () => {
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      btn.closest(".pd-acc").classList.toggle("is-collapsed", !open);
    });
  });

  /* ---------- Mobile: "See All Reviews" (first 3 shown on phones) ---------- */
  const moreBtn = $("#reviewsMore");
  const reviewsList = $("#reviewsList");
  if (moreBtn && reviewsList) {
    moreBtn.addEventListener("click", () => {
      const expanded = !reviewsList.classList.contains("is-expanded");
      reviewsList.classList.toggle("is-expanded", expanded);
      moreBtn.setAttribute("aria-expanded", String(expanded));
      moreBtn.textContent = expanded ? "Show Fewer Reviews" : "See All Reviews";
      if (expanded) { const fourth = reviewsList.children[3]; if (fourth) fourth.setAttribute("tabindex", "-1"), fourth.focus({ preventScroll: true }); }
    });
  }

  /* ---------- Review stars ---------- */
  $$(".review__stars").forEach((el) => {
    const n = parseInt(el.getAttribute("aria-label"), 10) || 5;
    el.innerHTML = '<img src="assets/icons/star.svg" alt="">'.repeat(n);
  });

  /* ---------- Color swatches ---------- */
  const info = $(".pd-info");
  if (info) {
    const base = info.dataset.name.replace(/ \(.*\)$/, "");
    const sync = () => {
      const c = $('input[name="color"]:checked', info);
      info.dataset.name = c ? `${base} (${c.value})` : base;
    };
    $$('input[name="color"]', info).forEach((r) => r.addEventListener("change", sync));
    sync();
  }
})();
