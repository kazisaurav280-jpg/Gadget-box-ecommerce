/* =========================================================
   GadgetBoX — product catalog used by the Cart page.
   Keys match the data-id of every "Add to cart" button on the site
   (Home, Shop, Hot Deals and the product details page).
   Prices are the current selling prices shown on those pages.
   ========================================================= */
window.GB_CATALOG = {
  p1: { name: "Gaming Laptop", sku: "#GLP10006", img: "p-gaming-laptop.png", price: 96000,
        desc: "A powerful laptop with a high-refresh display and dedicated graphics for smooth gaming, streaming and creative work." },
  p2: { name: "Bluetooth Mouse", sku: "#BTM10003", img: "p-mouse.png", price: 3500,
        desc: "Keep your desk clutter-free with a Bluetooth mouse that pairs wirelessly with your computer for easy everyday navigation." },
  p3: { name: "Mechanical Keyboard", sku: "#MKB10002", img: "p-keyboard.png", price: 6400,
        desc: "Bring a satisfying feel to every keystroke with a mechanical keyboard for everyday typing, focused work, and gaming." },
  p4: { name: "Wireless Headphones", sku: "#SHP10001", img: "p-headphones.png", price: 9600,
        desc: "Enjoy your favorite music wirelessly with over-ear Bluetooth headphones, designed for comfortable listening at home, at work, or on the go." },
  p5: { name: "Smartwatch", sku: "#SMW10005", img: "p-smartwatch.png", price: 6000,
        desc: "Track your workouts, heart rate and sleep, and see calls and messages at a glance on a bright, always-readable display." },
  p6: { name: "Samsung Tab", sku: "#SMT10008", img: "p-tablet.png", price: 25000,
        desc: "A slim tablet with a detachable keyboard cover, so you can switch from streaming and reading to typing notes in seconds." },
  p7: { name: "HP Laptop", sku: "#HPL10007", img: "p-slim-laptop.png", price: 25000,
        desc: "A slim, lightweight laptop with all-day battery life, built for study, office work and travel." },
  p8: { name: "Wireless Earbuds", sku: "#WEB10004", img: "p-earbuds.png", price: 4800,
        desc: "Compact true-wireless earbuds with a pocket-size charging case and clear sound for music and calls." },
  pd1: { name: "Lenovo Laptop", sku: "#HJ-3123IL", img: "pd-lenovo-laptop.png", price: 25000,
        desc: "15.6-inch Full HD laptop with 16GB RAM and AMD Radeon graphics for study, office work and entertainment." },

  /* Hot Deals (homepage) */
  d1: { name: "Mechanical Keyboard (Hot Deal)", sku: "#DL-MKB01", img: "deal-keyboard.png", price: 350,
        desc: "Limited-time deal on our mechanical keyboard with crisp, responsive switches and orange-and-white keycaps." },
  d2: { name: "Bluetooth Mouse (Hot Deal)", sku: "#DL-BTM02", img: "deal-mouse.png", price: 350,
        desc: "Limited-time deal on a wireless Bluetooth mouse for everyday navigation at home or at work." },
  d3: { name: "Wireless Headphones (Hot Deal)", sku: "#DL-SHP03", img: "p-headphones.png", price: 9600,
        desc: "Limited-time deal on over-ear Bluetooth headphones with deep bass and all-day comfort." },
  d4: { name: "Smartwatch (Hot Deal)", sku: "#DL-SMW04", img: "p-smartwatch.png", price: 6000,
        desc: "Limited-time deal on a fitness smartwatch with heart-rate, sleep tracking and notifications." }
};

/* ---------- Shared pricing (Cart + Checkout) ----------
   5% discount always applies; a coupon adds an extra % on top. */
window.GB_PRICING = {
  BASE_DISCOUNT: 0.05,
  COUPONS: { SAVE5: 0.05, BEAT20: 0.20 },
  totals(cart, coupon) {
    const C = window.GB_CATALOG;
    const ids = Object.keys(cart).filter((id) => C[id] && cart[id] > 0);
    const subtotal = ids.reduce((s, id) => s + C[id].price * cart[id], 0);
    const discount = Math.round(subtotal * this.BASE_DISCOUNT);
    const rate = coupon && this.COUPONS[coupon] ? this.COUPONS[coupon] : 0;
    const couponOff = Math.round(subtotal * rate);
    return { ids, subtotal, discount, coupon: rate ? coupon : null, couponRate: rate, couponOff, total: Math.max(0, subtotal - discount - couponOff) };
  },
  fmt(n) { return "BDT " + Math.round(n).toLocaleString("en-US"); }
};