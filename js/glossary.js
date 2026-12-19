(() => {
  "use strict";

  const POP_ID = "glossary-pop";
  const PAD = 12;

  function skip(node) {
    const parent = node.parentElement;
    if (!parent) return true;
    return Boolean(
      parent.closest(
        "a, button, script, style, code, textarea, .term, .nav, .share, h1, header, .site-header, .mast-brand, .brand-tag"
      )
    );
  }

  function linkTerms(root, terms) {
    const used = new Set();
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        if (skip(node)) return NodeFilter.FILTER_REJECT;
        return NodeFilter.FILTER_ACCEPT;
      },
    });
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    nodes.forEach((node) => {
      let guard = 0;
      while (node.parentNode && guard < 40) {
        guard += 1;
        const text = node.nodeValue || "";
        let best = null;
        terms.forEach((term) => {
          if (!term.autolink || used.has(term.id)) return;
          term.re.lastIndex = 0;
          const match = term.re.exec(text);
          if (!match) return;
          if (!best || match.index < best.index) {
            best = { term, index: match.index, length: match[0].length, word: match[0] };
          }
        });
        if (!best) break;
        used.add(best.term.id);
        const after = text.slice(best.index + best.length);
        const link = document.createElement("a");
        link.className = "term";
        link.href = `glossary.html#${best.term.id}`;
        link.dataset.termId = best.term.id;
        link.setAttribute("aria-expanded", "false");
        link.setAttribute("aria-controls", POP_ID);
        link.setAttribute("aria-haspopup", "dialog");
        link.append(document.createTextNode(best.word));
        const parent = node.parentNode;
        parent.insertBefore(document.createTextNode(text.slice(0, best.index)), node);
        parent.insertBefore(link, node);
        node.nodeValue = after;
        if (!after) break;
      }
    });
  }

  let terms = null;
  const byId = new Map();
  const queued = [];
  let pop = null;
  let openTerm = null;

  function ensurePop() {
    if (pop) return pop;
    pop = document.createElement("div");
    pop.id = POP_ID;
    pop.className = "glossary-pop";
    pop.hidden = true;
    pop.setAttribute("role", "dialog");
    pop.setAttribute("aria-modal", "false");
    pop.setAttribute("aria-labelledby", "glossary-pop-title");
    pop.innerHTML =
      '<div class="glossary-pop-head">' +
      '<p id="glossary-pop-title" class="glossary-pop-title"></p>' +
      '<button type="button" class="glossary-pop-close">Close</button>' +
      "</div>" +
      '<p class="glossary-pop-def"></p>' +
      '<a class="glossary-pop-more" href="glossary.html">Full entry in Glossary</a>';
    document.body.append(pop);
    pop.querySelector(".glossary-pop-close").addEventListener("click", () => closePop(true));
    return pop;
  }

  function placePop(anchor) {
    const box = ensurePop();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const maxW = Math.max(160, vw - PAD * 2);
    box.style.maxWidth = `${Math.min(352, maxW)}px`;
    box.style.left = "0px";
    box.style.top = "0px";
    const rect = anchor.getBoundingClientRect();
    const pr = box.getBoundingClientRect();
    let left = rect.left;
    if (left + pr.width > vw - PAD) left = vw - PAD - pr.width;
    if (left < PAD) left = PAD;
    let top = rect.bottom + 8;
    if (top + pr.height > vh - PAD) {
      const above = rect.top - 8 - pr.height;
      top = above >= PAD ? above : Math.max(PAD, vh - PAD - pr.height);
    }
    if (top < PAD) top = PAD;
    box.style.left = `${Math.round(left)}px`;
    box.style.top = `${Math.round(top)}px`;
  }

  function closePop(restoreFocus) {
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    if (openTerm) {
      openTerm.setAttribute("aria-expanded", "false");
      if (restoreFocus) openTerm.focus();
    }
    openTerm = null;
  }

  function openPop(anchor) {
    const id = anchor.dataset.termId;
    const term = byId.get(id);
    if (!term) return;
    const box = ensurePop();
    if (openTerm && openTerm !== anchor) openTerm.setAttribute("aria-expanded", "false");
    box.querySelector(".glossary-pop-title").textContent = term.title;
    box.querySelector(".glossary-pop-def").textContent = term.tip;
    const more = box.querySelector(".glossary-pop-more");
    more.href = `glossary.html#${term.id}`;
    box.hidden = false;
    openTerm = anchor;
    anchor.setAttribute("aria-expanded", "true");
    placePop(anchor);
  }

  function togglePop(anchor) {
    if (openTerm === anchor && pop && !pop.hidden) closePop(false);
    else openPop(anchor);
  }

  function onDocClick(event) {
    const term = event.target.closest("a.term");
    if (term) {
      event.preventDefault();
      togglePop(term);
      return;
    }
    if (pop && !pop.hidden && !event.target.closest(".glossary-pop")) closePop(false);
  }

  function onDocKey(event) {
    if (event.key === "Escape") {
      if (pop && !pop.hidden) {
        event.preventDefault();
        closePop(true);
      }
      return;
    }
    const term = event.target.closest && event.target.closest("a.term");
    if (!term) return;
    if (event.key === " " || event.key === "Spacebar") {
      event.preventDefault();
      togglePop(term);
    }
  }

  function bindPop() {
    if (bindPop.done) return;
    bindPop.done = true;
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onDocKey);
    window.addEventListener("resize", () => {
      if (openTerm && pop && !pop.hidden) placePop(openTerm);
    });
    window.addEventListener(
      "scroll",
      () => {
        if (openTerm && pop && !pop.hidden) placePop(openTerm);
      },
      true
    );
  }

  function link(root) {
    if (!root) return;
    if (!terms) {
      queued.push(root);
      return;
    }
    linkTerms(root, terms);
  }

  window.AtaxinGlossary = { link };

  fetch("data/glossary.json", { cache: "no-store" })
    .then((res) => (res.ok ? res.json() : null))
    .then((data) => {
      if (!data) return;
      terms = (data.terms || [])
        .map((term) => ({
          id: term.id,
          title: term.title || term.id,
          tip: term.tip,
          autolink: term.autolink !== false,
          pattern: term.pattern || "",
          re: new RegExp(term.pattern, "i"),
        }))
        .sort((a, b) => b.pattern.length - a.pattern.length);
      terms.forEach((term) => byId.set(term.id, term));
      bindPop();
      document.querySelectorAll("[data-glossary]").forEach((root) => linkTerms(root, terms));
      queued.splice(0).forEach((root) => {
        if (root.closest("[data-glossary]")) return;
        linkTerms(root, terms);
      });
    })
    .catch(() => {});
})();
