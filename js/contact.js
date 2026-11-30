/* =========================================================
   GadgetBoX - Contact page
   Front-end only: checks the form, then shows a "message sent"
   panel. Nothing is sent anywhere (there is no backend yet).
   ========================================================= */
(function () {
  "use strict";

  const form = document.getElementById("contactForm");
  if (!form) return;

  const sent = document.getElementById("contactSent");
  const sentEmail = document.getElementById("ctSentEmail");
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const rules = {
    name: (v) => (v.trim().length >= 2 ? "" : "Please enter your name."),
    email: (v) => (!v.trim() ? "Please enter your email." : EMAIL_RE.test(v.trim()) ? "" : "Please enter a valid email, like you@example.com."),
    message: (v) => (v.trim().length >= 10 ? "" : "Please write a message of at least 10 characters.")
  };

  function check(field) {
    const msg = rules[field.name](field.value);
    const err = document.getElementById(field.getAttribute("aria-describedby"));
    field.setAttribute("aria-invalid", String(!!msg));
    if (err) err.textContent = msg;
    return !msg;
  }

  const fields = Object.keys(rules).map((name) => form.elements[name]);

  // Re-check a field as the user fixes it (only once it has been flagged)
  fields.forEach((f) => f.addEventListener("input", () => { if (f.getAttribute("aria-invalid") === "true") check(f); }));

  function toast(html) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.innerHTML = html;
    el.classList.add("is-visible");
    clearTimeout(toast.t);
    toast.t = setTimeout(() => el.classList.remove("is-visible"), 2400);
  }

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const bad = fields.filter((f) => !check(f));
    if (bad.length) { bad[0].focus(); return; }

    sentEmail.textContent = form.elements.email.value.trim();
    form.hidden = true;
    sent.hidden = false;
    sent.focus();
    toast("Message sent. We'll be in touch soon.");
  });

  document.getElementById("ctAgain").addEventListener("click", () => {
    form.reset();
    fields.forEach((f) => f.removeAttribute("aria-invalid"));
    sent.hidden = true;
    form.hidden = false;
    form.elements.name.focus();
  });
})();
