/* =========================================================
   GadgetBoX — Order confirmed page
   Shows the order saved by checkout.js ("gb_last_order").
   ========================================================= */
(function () {
  "use strict";

  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const card = $("#ocCard");
  if (!card) return;

  let order = null;
  try { order = JSON.parse(localStorage.getItem("gb_last_order") || "null"); } catch (e) { order = null; }

  if (!order || !Array.isArray(order.items) || !order.items.length) {
    $("#ocNone").hidden = false;
    return;
  }

  const fmt = (window.GB_PRICING && window.GB_PRICING.fmt) || ((n) => "BDT " + Math.round(n).toLocaleString("en-US"));
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const set = (key, text) => document.querySelectorAll(`[data-oc="${key}"]`).forEach((el) => { el.textContent = text; });
  const dateFmt = (d) => d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  const placed = new Date(order.placedAt);
  const eta1 = new Date(placed); eta1.setDate(eta1.getDate() + 2);
  const eta2 = new Date(placed); eta2.setDate(eta2.getDate() + 4);

  set("number", "#" + order.number);
  set("date", "placed on " + dateFmt(placed));
  set("eta", `${eta1.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${eta2.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`);

  const a = order.address || {};
  set("addrLabel", a.label || "");
  set("addrText", a.text || [a.street, a.city].filter(Boolean).join(", "));
  set("addrPhone", a.phone ? "Phone: " + a.phone : "");

  const pay = order.payment || {};
  if (pay.type === "online") {
    set("payMethod", `Paid with ${pay.method}`);
    set("payStatus", `${fmt(order.total)} paid (demo payment: no money was charged).`);
    set("note", `We've received your payment via ${pay.method}. We'll let you know when your order ships.`);
  } else {
    set("payMethod", "Cash On Delivery");
    set("payStatus", `Please pay ${fmt(order.total)} in cash when your order arrives.`);
    set("note", "We'll let you know when your order ships. Keep the cash ready for the delivery person.");
  }

  $("#ocItems").innerHTML = order.items.map((it) => `
    <li class="oc-item">
      <img src="assets/images/${esc(it.img)}" alt="" width="64" height="64">
      <div class="oc-item__info">
        <p class="oc-item__name">${esc(it.name)}</p>
        <p class="oc-item__meta">${esc(it.sku || "")} · Qty ${it.qty}</p>
      </div>
      <p class="oc-item__price">${fmt(it.price * it.qty)}</p>
    </li>`).join("");

  set("subtotal", fmt(order.subtotal));
  set("discount", "- " + fmt(order.discount));
  set("total", fmt(order.total));
  if (order.coupon) {
    $('[data-oc-row="coupon"]').hidden = false;
    set("couponLabel", `Coupon ${order.coupon} (${Math.round(order.couponRate * 100)}%)`);
    set("coupon", "- " + fmt(order.couponOff));
  }

  card.hidden = false;
  $("#ocTitle").focus({ preventScroll: true });
})();
