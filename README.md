# SCA3.org

SCA3.org is a public ledger of research and news on spinocerebellar ataxia type 3 (SCA3), also called Machado-Joseph disease. It is for families living with the disease and for people following the science. Cards carry a title, a source, a date, a short excerpt, and a link to the original paper, trial, or story.

**Live site:** [https://sca3.org/](https://sca3.org/)

Headlines stay with their publishers. Each card links out. A parent-language summary appears when one has been cached from that paper’s abstract.

The home page welcomes families and points them to a place to start. The research list lives on its own page.

Pages:

- [About SCA3](about.html) — a plain-language introduction, checked against GeneReviews and the papers cited on that page.
- [Open trials](trials.html) — interventional SCA3 studies a registry still lists as recruiting or not yet recruiting. `fetch.py` refreshes `data/trials.json` on the weekly run and leaves Servier’s S233107 off while the public CTIS page lists that trial as end of trial on 11 September 2026.
- [Pipeline](pipeline.html) — therapy programs by stage, from the 5 October 2026 review.
- [Where things stand](stand.html) — care, the treatment pipeline, reproductive options, and guidance for at-risk minors, reviewed 22 October 2026.
- [For families at risk](families.html) — inheritance, testing, pregnancy, talking with children, NAF’s virtual counseling offer, and the ESMI and READISCA studies.
- [Glossary](glossary.html) — short definitions. The first use of a term on other pages opens a short definition in place, with a link to the full entry.
- [Resources](resources.html) — NAF, CRC-SCA, GeneReviews, NORD, clinics, and registries.
- [Clinics and centers](centers.html) — ataxia clinics, research centers, and study consortia, checked in December 2026.

Plain-language summaries live in `data/summaries.json`, cached by DOI or id. The weekly job asks a chat model once for each new paper that has an abstract and is not already cached.

To turn summaries on, add one Actions secret. Create a free key in [Google AI Studio](https://aistudio.google.com/apikey), then open **Settings → Secrets and variables → Actions** and save it as `GEMINI_API_KEY`. The next run calls Gemini’s OpenAI-compatible endpoint (`https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`) with the model `gemini-3.8-flash` and `Authorization: Bearer`. Requests are spaced about 15 seconds apart so a batch of new papers stays under the free-tier limit of about 5 requests a minute. If Gemini answers HTTP 429, the job waits for `Retry-After` when that is at least 15 seconds, and otherwise waits 15 seconds and then 30.

Until `GEMINI_API_KEY` is set, the job prints one note that summaries are paused and keeps publishing the site. Cached summaries stay as they are. The job never writes a generic stand-in sentence.

A different OpenAI-compatible endpoint still overrides Gemini when these secrets are set:

- `SCA3_SUMMARY_URL` — full URL of a `POST .../chat/completions` endpoint. For Microsoft Foundry, use the project chat completions URL from the portal.
- `SCA3_SUMMARY_TOKEN` — sent as `Authorization: Bearer`. Or set `SCA3_SUMMARY_API_KEY` instead, which is sent as the `api-key` header Foundry uses.
- `SCA3_SUMMARY_MODEL` — optional. Leave it empty to use `gemini-3.8-flash` with Gemini, or `openai/gpt-4.1-mini` with another endpoint. On Foundry this should be the deployment name.

GitHub Models (`models.github.ai`) was retired on 30 July 2026. That host still answers every path with HTTP 200 and a plain-text body of `OK`. The workflow `GITHUB_TOKEN` is sent only there, and only when `SCA3_SUMMARY_URL` points at it. A timeout, HTTP 429, HTTP 5xx, or other unexpected non-JSON body is tried up to three times. The plain-text `OK` stops further summary calls for that run. If a call fails, or the paper has no abstract, that item stays as a title with no summary. The prompt asks for one or two short sentences, about 35 words, in everyday language, with at most one number and no hope the abstract does not state.

## Weekly refresh

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) refreshes the ledger and deploys the site. It runs:

- once a week, on Wednesday at 8:00 PM America/Phoenix (Thursday at 03:00 UTC)
- on every push to `main`
- when someone starts it by hand (`workflow_dispatch` on the Actions tab)

The job runs `python3 fetch.py`, copies the HTML pages, `sitemap.xml`, `robots.txt`, `css/`, `js/`, `img/`, and `data/` into a static bundle, then publishes that bundle with the official GitHub Pages actions (`configure-pages`, `upload-pages-artifact`, `deploy-pages`). A `CNAME` file is not part of that bundle. This site is published from a GitHub Actions workflow, and GitHub ignores a `CNAME` file in that case. The custom domain is the value saved under **Settings → Pages**.

A source that fails is logged and skipped. The National Ataxia Foundation site often answers GitHub-hosted runners with a block page; the job then reads archived copies of the foundation’s own RSS feed and still links to `ataxia.org`. PubMed is not used, because it often blocks CI hosts. If a run collects no articles at all, `fetch.py` leaves the existing `data/articles.json` in place and exits successfully.

When a run does collect articles, it merges them into the ledger instead of replacing it. Duplicates collapse on DOI, trial id, or title. The file is capped at 240 articles, and that cap reserves space for items from the first half of 2026 so the shelf still reaches January 2026. The page groups cards by month and offers “Show earlier entries.”

`configure-pages` is called with `enablement: true`. The workflow’s `GITHUB_TOKEN` cannot create a Pages site (that needs a personal access token, or a GitHub App with `administration:write` and `pages:write`). If this repository has never had Pages turned on, open **Settings → Pages → Build and deployment → Source** and choose **GitHub Actions** once. After that, this workflow can deploy on its own. The live site is [https://sca3.org/](https://sca3.org/). Asset and data URLs in the pages are relative (`css/style.css`, `js/app.js`, `data/articles.json`), so they resolve from the domain root. Serving this repository’s root locally matches that layout.

## Refresh locally

From the repository root (Python 3, standard library only):

```bash
python3 fetch.py
python3 -m http.server 8765
```

Open [http://127.0.0.1:8765/](http://127.0.0.1:8765/).

The same commands are `npm run fetch` and `npm run serve`.

Set `SCA3_PREPRINT_FROM=2026-01-01` to ask the bioRxiv and medRxiv APIs for the whole year instead of the recent window. Europe PMC already searches preprints back to January 2026 on every run.

## Layout

| Path | Role |
|------|------|
| `index.html` | Why the site exists, three starting points, where research stands, and the latest items |
| `research.html` | Where things stand, filters, and the full research list |
| `about.html` | What SCA3 is |
| `trials.html` | Open interventional trials |
| `pipeline.html` | Therapy board, reviewed 5 October 2026 |
| `working.html` | Companies and organizations working on SCA3, with delayed stock closes for the public ones |
| `stand.html` | Where care and trials stand, as of 22 October 2026 |
| `families.html` | For families at risk |
| `glossary.html` | Term definitions |
| `resources.html` | Organizations, clinics, registries |
| `centers.html` | Ataxia clinics, research centers, and study consortia |
| `css/style.css` | Layout, including small screens |
| `fonts/` | Self-hosted Newsreader and Libre Franklin (SIL Open Font License) |
| `img/mark.svg` | Header and favicon. A small CAG-helix mark drawn for this site |
| `img/cajal-purkinje.webp` | Drawing used on the social card |
| `js/app.js` | Loads the research list, evidence labels, family lines, filters, month groups |
| `js/home.js` | Latest plain-language items on the home page |
| `js/board.js` | Where-things-stand board on the research page |
| `sitemap.xml` | Public page list for https://sca3.org/ |
| `robots.txt` | Points crawlers at that sitemap |
| `js/registry.js` | “Checked against” marks from `data/registry.json` |
| `js/trials.js` | Renders `data/trials.json` |
| `fetch.py` | Source fetch, evidence labels, abstract summaries, registry checks, open trials, and stock closes. Not deployed. |
| `data/articles.json` | Article ledger, including evidence labels and access links |
| `data/trials.json` | Open interventional trials, with the registry check on each study |
| `data/pipeline.json` | Pipeline programs, including whether any is approved. The home banner reads this file |
| `data/registry.json` | ClinicalTrials.gov v2 and EU CTIS statuses read by the weekly job |
| `data/changes.json` | What changed this month, diffed against the previous refresh |
| `data/stocks.json` | Delayed last closes for the public companies on Who’s working |
| `data/summaries.json` | Cached plain-language summaries, one per DOI or id |
| `data/glossary.json` | Terms used for the dotted in-page definitions |

## Sources

Europe PMC and Crossref supply the journal record. bioRxiv and medRxiv are queried directly for recent preprints, and Europe PMC’s preprint index covers the earlier months of 2026. ClinicalTrials.gov API v2 is searched for `SCA3 OR "Machado-Joseph" OR ATXN3`. The National Ataxia Foundation is read from its RSS feed when the host allows it. News comes from a small set of publisher feeds and from a news search limited to named outlets. Items have to mention SCA3, Machado-Joseph disease, ataxin-3, or a named SCA3 program. A paper that only mentions *ATXN3* in an unrelated disease is left out.

## Design

Sans-serif only. The font pairing is one setting, `data-font` on the `<html>` tag: `bricolage` (default, Bricolage Grotesque with Hanken Grotesk), `archivo` (Archivo, wide for headings), or `unbounded` (Unbounded with Public Sans). The home page opens with why the site exists, then Start here. The research heading and deck sit together in `index.html` under the comment “Homepage heading.” A deep blue band holds that heading. The no-approved-treatment statement sits on a soft blue block with a deep blue rule. Counts under it are read from `data/trials.json` and `data/pipeline.json`. Color is `data-palette` on the `<html>` tag: `blue-gray` (default) or `blue-gray-orange`, which adds one muted warm accent for the nav underline, the hero kicker, and the first count. Research pages set `data-voice="research"` on `<body>` and use a grayer blue. The same footer, including the small-print disclaimer, is on every page. Free full text and free abstract stay small text labels. The favicon is the original CAG-helix mark. The Cajal drawing remains the social-card image.
