(() => {
  "use strict";

  const labels = {
    x: "X",
    reddit: "Reddit",
    facebook: "Facebook",
    email: "Email",
  };

  function escapeAttr(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  function hrefs(url, title) {
    const u = encodeURIComponent(url);
    const t = encodeURIComponent(title);
    const body = encodeURIComponent(`${title}\n\n${url}`);
    return {
      x: `https://twitter.com/intent/tweet?url=${u}&text=${t}`,
      reddit: `https://www.reddit.com/submit?url=${u}&title=${t}`,
      facebook: `https://www.facebook.com/sharer/sharer.php?u=${u}`,
      email: `mailto:?subject=${t}&body=${body}`,
    };
  }

  function link(name, href, label) {
    const external = href.startsWith("mailto:")
      ? ""
      : ' target="_blank" rel="noopener noreferrer"';
    return `<a class="share-btn" href="${escapeAttr(href)}"${external} aria-label="${escapeAttr(label)}">${labels[name]}</a>`;
  }

  function html(url, title, options) {
    const opts = options || {};
    const label = opts.label || "Share";
    const groupLabel = opts.groupLabel || label;
    const safeTitle = title || "SCA3.org";
    const links = hrefs(url, safeTitle);
    return `<div class="share" role="group" aria-label="${escapeAttr(groupLabel)}">
      <span class="share-label">${escapeAttr(label)}</span>
      ${link("x", links.x, "Share on X")}
      ${link("reddit", links.reddit, "Share on Reddit")}
      ${link("facebook", links.facebook, "Share on Facebook")}
      ${link("email", links.email, "Share by email")}
      <button type="button" class="share-btn" data-copy-url="${escapeAttr(url)}" aria-label="Copy link"><span class="icon-copy">Copy</span><span class="icon-check">Copied</span></button>
    </div>`;
  }

  function mountAll() {
    document.querySelectorAll("[data-share-url]").forEach((el) => {
      if (el.dataset.shareReady === "true") return;
      el.dataset.shareReady = "true";
      el.innerHTML = html(el.dataset.shareUrl, el.dataset.shareTitle || document.title, {
        label: "Share",
        groupLabel: el.dataset.shareLabel || "Share this page",
      });
    });
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text);
    }
    return new Promise((resolve, reject) => {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.top = "0";
      area.style.left = "0";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.focus();
      area.select();
      try {
        const ok = document.execCommand("copy");
        area.remove();
        if (ok) resolve();
        else reject(new Error("copy failed"));
      } catch (err) {
        area.remove();
        reject(err);
      }
    });
  }

  function liveRegion() {
    let live = document.getElementById("share-live");
    if (!live) {
      live = document.createElement("div");
      live.id = "share-live";
      live.className = "visually-hidden";
      live.setAttribute("aria-live", "polite");
      document.body.appendChild(live);
    }
    return live;
  }

  const copyTimers = new WeakMap();

  document.addEventListener("click", (event) => {
    const button = event.target.closest("[data-copy-url]");
    if (!button) return;
    const url = button.getAttribute("data-copy-url");
    if (!url) return;
    copyText(url)
      .then(() => {
        button.dataset.copied = "true";
        button.setAttribute("aria-label", "Link copied");
        const live = liveRegion();
        live.textContent = "";
        live.textContent = "Link copied";
        const previous = copyTimers.get(button);
        if (previous) window.clearTimeout(previous);
        copyTimers.set(
          button,
          window.setTimeout(() => {
            button.dataset.copied = "false";
            button.setAttribute("aria-label", "Copy link");
          }, 2000)
        );
      })
      .catch(() => {
        button.dataset.copied = "false";
        button.setAttribute("aria-label", "Could not copy link");
        const live = liveRegion();
        live.textContent = "";
        live.textContent = "Could not copy link";
      });
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountAll);
  } else {
    mountAll();
  }

  window.AtaxinShare = { html, hrefs };
})();
