(() => {
  "use strict";

  const root = document.getElementById("new-root");
  if (!root) return;

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatDay(iso) {
    if (!iso) return "";
    const raw = String(iso);
    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(raw);
    const date = new Date(dateOnly ? `${raw}T12:00:00Z` : raw);
    if (Number.isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat("en-US", {
        timeZone: dateOnly ? "UTC" : "America/Phoenix",
        month: "long",
        day: "numeric",
        year: "numeric",
      }).format(date);
    } catch {
      return raw.slice(0, 10);
    }
  }

  function doiFrom(text) {
    const match = String(text || "").match(/10\.\d{4,9}\/[^\s"'<>]+/i);
    if (!match) return "";
    return match[0].replace(/[.,);]+$/, "").toLowerCase();
  }

  function normalizeLink(url) {
    try {
      const parsed = new URL(url);
      parsed.hash = "";
      return `${parsed.hostname.replace(/^www\./, "")}${parsed.pathname.replace(/\/$/, "")}`.toLowerCase();
    } catch {
      return String(url || "").trim().toLowerCase();
    }
  }

  function indexSummaries(payload) {
    const byId = new Map();
    const byLink = new Map();
    for (const item of payload.items || []) {
      const text = String(item.summary || "").trim();
      if (!text) continue;
      const id = String(item.id || "").trim().toLowerCase();
      const doi = doiFrom(item.link) || doiFrom(id);
      if (id) byId.set(id, text);
      if (doi) byId.set(doi, text);
      if (item.link) byLink.set(normalizeLink(item.link), text);
    }
    return { byId, byLink };
  }

  function summaryFor(article, index) {
    const doi = doiFrom(article.link) || doiFrom(article.id);
    if (doi && index.byId.has(doi)) return index.byId.get(doi);
    const id = String(article.id || "").trim().toLowerCase();
    if (id && index.byId.has(id)) return index.byId.get(id);
    return index.byLink.get(normalizeLink(article.link)) || "";
  }

  function statusMark(trial) {
    const key = String(trial.status_key || "").replace(/[^a-z_]/g, "");
    const label = window.AtaxinVoice
      ? AtaxinVoice.pillLabel(trial.status_key, trial.status)
      : trial.status || "";
    if (!label) return "";
    return `<p class="status-mark ${escapeHtml(key)}"><span class="sq" aria-hidden="true"></span>${escapeHtml(label)}</p>`;
  }

  function milestoneFrom(programs) {
    const item = (programs || []).find((program) => /troriluzole/i.test(program.name || ""));
    const plain = item && item.plain ? String(item.plain) : "";
    const when = plain.match(/FDA decision target is the ([^.]+)/i);
    if (!item || !when) return null;
    return {
      name: item.name,
      when: when[1],
      unapproved: /unapproved/i.test(plain),
    };
  }

  function renderProgress(trialsPayload, pipelinePayload) {
    const slot = document.getElementById("progress-row");
    if (!slot) return;
    if (!trialsPayload && !pipelinePayload) {
      slot.innerHTML = `<p class="progress-loading">The latest counts could not be loaded.</p>`;
      return;
    }
    const trials = (trialsPayload && trialsPayload.trials) || [];
    const recruiting = trials.filter((trial) => trial && trial.status_key === "recruiting").length;
    const programs = (pipelinePayload && pipelinePayload.programs) || [];
    const milestone = milestoneFrom(programs);
    const bits = [];
    if (trialsPayload) {
      bits.push(`<article class="stat">
        <p class="stat-value">${recruiting}</p>
        <p class="stat-label">Recruiting now</p>
      </article>`);
    }
    if (pipelinePayload) {
      bits.push(`<article class="stat">
        <p class="stat-value">${programs.length}</p>
        <p class="stat-label">Programs listed</p>
      </article>`);
    }
    if (milestone) {
      bits.push(`<article class="stat">
        <p class="stat-kicker">${escapeHtml(milestone.name)}</p>
        <p class="stat-value stat-value-text">${escapeHtml(milestone.when)}</p>
        <p class="stat-label">FDA decision target</p>
        ${milestone.unapproved ? `<p class="stat-note">Unapproved</p>` : ""}
      </article>`);
    }
    slot.innerHTML = bits.join("");
  }

  function renderTrials(payload) {
    const slot = document.getElementById("home-trials");
    if (!slot) return;
    const trials = (payload.trials || []).filter((trial) => trial && trial.title).slice(0, 4);
    if (!trials.length) {
      slot.innerHTML = `<p>No open studies were in the last refresh.</p>`;
      return;
    }
    slot.innerHTML = `<ol class="ruled">${trials
      .map((trial) => {
        const primary = (trial.links || [])[0] || {};
        const href = /^https?:\/\//.test(primary.url || "") ? primary.url : "trials.html";
        const meta = [trial.sponsor, trial.phase].filter(Boolean).join(" · ");
        return `<li>
          <h3><a href="${escapeHtml(href)}" rel="noopener noreferrer">${escapeHtml(trial.title)}</a></h3>
          ${meta ? `<p class="item-kicker">${escapeHtml(meta)}</p>` : ""}
          ${statusMark(trial)}
        </li>`;
      })
      .join("")}</ol>`;
    if (window.AtaxinGlossary) AtaxinGlossary.link(slot);
  }

  Promise.all([
    fetch("data/articles.json", { cache: "no-store" }),
    fetch("data/summaries.json", { cache: "no-store" }).catch(() => null),
    fetch("data/trials.json", { cache: "no-store" }).catch(() => null),
    fetch("data/pipeline.json", { cache: "no-store" }).catch(() => null),
  ])
    .then(async ([articlesRes, summaryRes, trialsRes, pipelineRes]) => {
      const trialsPayload = trialsRes && trialsRes.ok ? await trialsRes.json() : null;
      const pipelinePayload = pipelineRes && pipelineRes.ok ? await pipelineRes.json() : null;
      renderProgress(trialsPayload, pipelinePayload);
      if (trialsPayload) {
        renderTrials(trialsPayload);
      } else {
        const slot = document.getElementById("home-trials");
        if (slot) slot.innerHTML = `<p>The trials list could not be loaded. <a href="trials.html">Open trials</a>.</p>`;
      }
      if (!articlesRes.ok) throw new Error("missing articles");
      const payload = await articlesRes.json();
      const index =
        summaryRes && summaryRes.ok ? indexSummaries(await summaryRes.json()) : { byId: new Map(), byLink: new Map() };
      const latest = (payload.articles || [])
        .filter((article) => article && article.title && article.link)
        .slice()
        .sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")))
        .slice(0, 4);
      if (!latest.length) {
        root.innerHTML = `<p>Nothing new is listed yet. <a href="research.html">The research page</a> is still there.</p>`;
        return;
      }
      root.innerHTML = `<ol class="ruled">${latest
        .map((article) => {
          const when = formatDay(article.date);
          const source = [article.source, when].filter(Boolean).join(" · ");
          const summary = summaryFor(article, index);
          return `<li>
            ${source ? `<p class="item-kicker">${escapeHtml(source)}</p>` : ""}
            <h3><a href="${escapeHtml(article.link)}" rel="noopener noreferrer">${escapeHtml(article.title)}</a></h3>
            ${summary ? `<p class="item-deck">${escapeHtml(summary)}</p>` : ""}
          </li>`;
        })
        .join("")}</ol>`;
      if (window.AtaxinGlossary) AtaxinGlossary.link(root);
    })
    .catch(() => {
      root.innerHTML = `<p>The latest items could not be loaded. <a href="research.html">Open the research page</a>.</p>`;
    });
})();
