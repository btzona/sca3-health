(() => {
  "use strict";

  const form = document.getElementById("contact-form");
  const status = document.getElementById("contact-status");
  if (!form || !status) return;

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = form.querySelector("button[type='submit']");
    if (button) button.disabled = true;
    status.textContent = "Sending.";
    status.classList.remove("is-error");
    try {
      const response = await fetch(form.action, {
        method: "POST",
        body: new FormData(form),
        headers: { Accept: "application/json" },
      });
      const data = await response.json();
      if (response.ok && data && data.success) {
        form.reset();
        status.textContent = "Sent.";
      } else {
        status.textContent = "The message did not go through. Try again.";
        status.classList.add("is-error");
      }
    } catch (err) {
      status.textContent = "The message did not go through. Try again.";
      status.classList.add("is-error");
    }
    if (button) button.disabled = false;
  });
})();
