(() => {
  "use strict";

  const dateEl = document.getElementById("mast-date");
  if (dateEl) {
    const now = new Date();
    try {
      dateEl.dateTime = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Phoenix",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
      dateEl.textContent = new Intl.DateTimeFormat("en-US", {
        timeZone: "America/Phoenix",
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(now);
    } catch (err) {
      dateEl.textContent = "Updated weekly";
    }
  }

  const button = document.querySelector(".nav-toggle");
  const nav = document.getElementById("site-nav");
  if (!button || !nav) return;
  button.addEventListener("click", () => {
    const open = button.getAttribute("aria-expanded") === "true";
    button.setAttribute("aria-expanded", String(!open));
    nav.classList.toggle("is-open", !open);
  });
  nav.addEventListener("click", (event) => {
    if (event.target.closest("a") && window.matchMedia("(max-width: 1080px)").matches) {
      button.setAttribute("aria-expanded", "false");
      nav.classList.remove("is-open");
    }
  });
})();
