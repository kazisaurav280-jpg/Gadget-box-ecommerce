/* =========================================================
   GadgetBoX — shared address book (Account › Shipping Address + Checkout)
   Saved in localStorage:
     "gb_addresses"        → [{ id, title, country, city, postal, street }]
     "gb_address_selected" → id of the default delivery address
   Addresses saved by the older checkout form ({ label, street, city, phone })
   are converted automatically.
   ========================================================= */
window.GB_ADDRESSES = (function () {
  "use strict";

  const KEY = "gb_addresses";
  const SEL = "gb_address_selected";
  const COUNTRIES = ["Bangladesh", "India", "Nepal", "Pakistan", "Sri Lanka", "United Arab Emirates", "United Kingdom", "United States"];
  const DEFAULTS = [
    { id: "a1", title: "Home", country: "Bangladesh", city: "Dhaka", postal: "1205", street: "House 12, Road 5, Dhanmondi" },
    { id: "a2", title: "Office", country: "Bangladesh", city: "Dhaka", postal: "1213", street: "House 8, Road 3, Banani" }
  ];

  const read = (key, fallback) => {
    try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
    catch (e) { return fallback; }
  };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* ignore */ } };

  function migrate(a, i) {
    if (a && "title" in a && "postal" in a) return a;
    let city = (a && a.city) || "", postal = "";
    const m = city.match(/^(.*?)[\s,]+(\d{3,6})$/);
    if (m) { city = m[1]; postal = m[2]; }
    const label = a && a.label;
    const title = label && !/^Address \d+$/.test(label) ? label : (i === 0 ? "Home" : i === 1 ? "Office" : "Other");
    return { id: (a && a.id) || "a" + Date.now().toString(36) + i, title, country: "Bangladesh", city, postal, street: (a && a.street) || "" };
  }

  function list() {
    const raw = read(KEY, null);
    if (!Array.isArray(raw) || !raw.length) return DEFAULTS.map((a) => ({ ...a }));
    return raw.map(migrate);
  }

  function save(addresses) { write(KEY, addresses); }

  function defaultId(addresses) {
    const all = addresses || list();
    const id = read(SEL, null);
    return all.some((a) => a.id === id) ? id : (all[0] && all[0].id);
  }

  function setDefault(id) { write(SEL, id); }

  function format(a) {
    if (!a) return "";
    const cityLine = [a.city, a.postal].filter(Boolean).join(" ");
    return [a.street, cityLine, a.country && a.country !== "Bangladesh" ? a.country : ""].filter(Boolean).join(", ");
  }

  const newId = () => "a" + Date.now().toString(36);

  /* Shared form validation: returns an error message, or "" when valid */
  function validate(a) {
    if (!a.street) return { field: "street", message: "Please enter the street address." };
    if (!a.city) return { field: "city", message: "Please enter the city." };
    if (a.postal && !/^[A-Za-z0-9 -]{3,10}$/.test(a.postal)) return { field: "postal", message: "Please enter a valid postal code, or leave it empty." };
    return null;
  }

  return { COUNTRIES, list, save, defaultId, setDefault, format, newId, validate };
})();
