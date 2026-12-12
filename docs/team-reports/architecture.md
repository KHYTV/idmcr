# Team report: Architecture

> Verbatim output of the architecture specialist: file structure, shared layout, JSON data + vanilla JS rendering, search/filter/pagination, i18n, URL scheme, paths, no-JS fallback, data schemas.
> Superseded where it conflicts with `docs/BLUEPRINT.md` (see its Decisions log).

---

## EVALUATION

BORROW
- CSMaP: publications and outputs are structured records with type, area and tag facets plus search. This is the main pattern to copy architecturally. Every list page should be built from one JSON array, with facets computed from the data rather than hand-written. Keep their idea of a deep link per output.
- CSMaP "Data & Tools": tools as their own record type with release date, version and repo/package links. Maps cleanly to tools.json.
- CSMaP and Penn people: people grouped by role, with an alumni group that shows current position. Implement as a `role` enum plus `status: current|alumni`, so a person moves to alumni by editing one field and no markup changes.
- Penn publications: grouping by year and collapsible Abstract/Links/BibTeX. Use native `<details>`, which needs no JS and is accessible.
- Stanford: role filter tabs over the people grid. Do this as client-side filtering on the same people.json.
- Stanford/CSMaP: research areas with their own sub-entries. Implement as areas.json linked by id to projects, publications, tools and news. One area page section then lists everything related through those cross-references.

AVOID
- Penn/Stanford thin research pages (stacked paragraphs, no status, team or outputs). Give projects their own record type with status, members, dates and linked outputs, and a detail page (project.html?id=).
- Penn/Stanford long lists with no search or filters. Every list over about 15 items gets search, facets and pagination, with state kept in the URL so it can be shared.
- CSMaP dense abstracts only. Add an optional bilingual `summary` (plain-language, 1-2 sentences) shown before the abstract.
- "Load More" with no URL state (Stanford). Users can't share or bookmark a position. Use numbered pages stored as `?page=`.
- Hand-maintained HTML per item (all three appear CMS-driven, which we can't use without a build). Never write per-item HTML. Content editors only touch JSON.
- Free-text authors (Penn/Stanford APA strings). Use structured authors with optional `personId`, so lab members link to their profiles and per-person publication lists work.
- Heavy hero images and social-feed embeds (Stanford): third-party scripts and CDNs are not allowed, and they add weight and privacy cost.

---

## SPEC

# Architecture Spec: 데이터커뮤니케이션연구소 / Data Communication Lab (static, no build)

## 0. Principles
- Plain HTML, CSS and ES modules (`<script type="module">`). No bundler, framework, CDN or npm runtime dependency.
- All content lives in `data/*.json`. Developers own the HTML, CSS and JS. Editors edit JSON only.
- All URLs are **relative** (no leading `/`), so the site works at `https://<user>.github.io/<repo>/`, at a custom domain root, and on any local static server.
- Korean is the default and the static HTML text is written in Korean. English is applied by JS.
- **The site must be served over HTTP.** Opening it via `file://` is not supported because ES modules and `fetch` are blocked there.

## 1. Folder structure (root = `D:/alcohol studies/datacomm-lab`)
```
datacomm-lab/
├─ index.html            # home
├─ about.html            # mission, history, partners, contact/location
├─ research.html         # areas + project cards (filter by area/status)
├─ project.html          # detail: ?id=<project-id>
├─ publications.html     # search + facets + pagination; deep link #pub-<id>
├─ tools.html            # data & tools
├─ people.html           # grouped by role, role tabs, alumni section
├─ person.html           # detail: ?id=<person-id>
├─ news.html             # news + events list (filter by type/year)
├─ post.html             # detail: ?id=<news-id>
├─ join.html             # opportunities (positions, participation), contact CTA
├─ 404.html              # self-contained (inline CSS/JS), see §6
├─ .nojekyll             # empty file; disables Jekyll on GitHub Pages
├─ robots.txt
├─ sitemap.xml           # static list of the 10 top-level pages (hand-edited)
├─ README.md             # how to edit data, run locally, deploy
├─ assets/
│  ├─ css/
│  │  ├─ tokens.css      # design tokens (owned by design area)
│  │  ├─ base.css        # reset, typography, layout primitives
│  │  ├─ components.css  # header, footer, cards, badges, filters, pagination
│  │  └─ pages.css       # page-specific rules, scoped by body[data-page]
│  ├─ fonts/             # optional self-hosted woff2 (OFL), else system stack
│  ├─ img/
│  │  ├─ logo.svg        # original mark (design area)
│  │  ├─ people/         # <person-id>.webp, 400x400
│  │  ├─ projects/       # <project-id>.webp, 1200x675 (16:9)
│  │  ├─ news/           # <news-id>.webp, 1200x675
│  │  └─ areas/          # <area-id>.svg icons
│  └─ js/
│     ├─ boot.js         # single entry point for every page
│     ├─ core/
│     │  ├─ config.js    # constants (page sizes, storage keys, role order)
│     │  ├─ nav.js       # NAV + FOOTER definition (menu area edits this)
│     │  ├─ strings.js   # UI strings {ko:{}, en:{}}
│     │  ├─ i18n.js      # lang state, t(), tr(), applyStatic(), toggle
│     │  ├─ data.js      # loadData(names[]) with cache + index by id
│     │  ├─ dom.js       # h() element builder, clear(), text-safe helpers
│     │  ├─ url.js       # getParams(), setParams(), pageHref()
│     │  ├─ search.js    # normalize(), buildIndex(), match()
│     │  ├─ facets.js    # facet counting + filtering
│     │  ├─ paginate.js  # slice + pagination model
│     │  ├─ format.js    # dates (Intl), author lists, citation text
│     │  └─ layout.js    # renders header/footer, lang toggle, mobile menu
│     ├─ components/     # pure functions returning elements
│     │  ├─ badge.js  card.js  pub-item.js  person-card.js  project-card.js
│     │  ├─ news-card.js  tool-card.js  filters.js  pagination.js  states.js
│     └─ pages/
│        ├─ home.js about.js research.js project.js publications.js tools.js
│        ├─ people.js person.js news.js post.js join.js
├─ data/
│  ├─ site.json  areas.json  projects.json  people.json
│  ├─ publications.json  tools.json  news.json  opportunities.json
│  └─ schema/            # JSON Schema (draft 2020-12), one per data file
│     └─ site.schema.json areas.schema.json ... opportunities.schema.json
├─ scripts/
│  └─ check-data.mjs     # optional validator, Node >=18, zero deps (§10)
└─ .github/workflows/check-data.yml   # optional: runs check-data on push (no build)
```
Pages stay flat at the root, so every page has the same relative depth and the same `assets/...` and `data/...` prefixes.

## 2. Page template (every page except 404)
```html
<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>연구 | 데이터커뮤니케이션연구소</title>
  <meta name="description" content="(Korean page description)">
  <link rel="icon" href="assets/img/logo.svg" type="image/svg+xml">
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/components.css">
  <link rel="stylesheet" href="assets/css/pages.css">
  <script>
  (function(){var d=document.documentElement,l='ko';
   try{var q=new URLSearchParams(location.search).get('lang');
     if(q==='en'||q==='ko'){localStorage.setItem('dcl-lang',q);l=q;}
     else{l=localStorage.getItem('dcl-lang')||'ko';}}catch(e){}
   if(l!=='ko'&&l!=='en')l='ko';
   d.lang=l;d.classList.add('js');if(l!=='ko')d.classList.add('i18n-pending');
   setTimeout(function(){d.classList.remove('i18n-pending')},1500);})();
  </script>
  <script type="module" src="assets/js/boot.js"></script>
</head>
<body data-page="research">
  <a class="skip-link" href="#main" data-i18n="a11y.skip">본문 바로가기</a>
  <header id="site-header" class="site-header">
    <!-- STATIC FALLBACK: replaced by layout.js. Keep identical on all pages. -->
    <nav class="nav-fallback" aria-label="주 메뉴">
      <a href="index.html">홈</a> <a href="about.html">소개</a> <a href="research.html">연구</a>
      <a href="publications.html">논문</a> <a href="tools.html">데이터·도구</a>
      <a href="people.html">구성원</a> <a href="news.html">소식</a> <a href="join.html">참여·채용</a>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <h1 data-i18n="page.research.title">연구</h1>
    <p class="lede" data-i18n="page.research.lede">(Korean static intro)</p>
    <div id="app" aria-live="polite"><!-- rendered by pages/research.js --></div>
    <noscript><p class="noscript">이 목록은 JavaScript가 필요합니다. / This list requires JavaScript.</p></noscript>
  </main>
  <footer id="site-footer" class="site-footer">
    <p>© 데이터커뮤니케이션연구소 · Data Communication Lab</p>
  </footer>
</body>
</html>
```
- CSS: `.i18n-pending #site-header, .i18n-pending main, .i18n-pending #site-footer { visibility: hidden; }`. This prevents a Korean-to-English flash. `i18n.js` removes the class after the first English apply, and the inline 1500 ms timeout removes it as a fail-safe.
- `.js .nav-fallback` stays visible until layout.js replaces the header. That is intentional, so there is no blank header while loading.
- **Header/footer reuse without a build step:** `layout.js` builds both from `nav.js` and `site.json` (synchronous for nav, `site.json` fills footer contact). No HTML partial fetching. The only per-page duplication is the short fallback `<nav>` and the `<title>`/`<h1>`, which is acceptable. Active link: compare the `body[data-page]` value to `NAV[i].page` and set `aria-current="page"`.

## 3. Boot and module contracts
`boot.js`:
```js
import { initI18n, onLangChange } from './core/i18n.js';
import { renderLayout } from './core/layout.js';
const page = document.body.dataset.page;               // e.g. "research"
initI18n();                                            // reads documentElement.lang
renderLayout(page);                                    // header + footer
const mod = await import(`./pages/${page}.js`);        // relative to boot.js
const ctx = { page, root: document.getElementById('app') };
await mod.render(ctx);                                 // first render
onLangChange(() => { renderLayout(page); mod.render(ctx); });
```
- Every `pages/*.js` exports `async function render(ctx)`. It must be **idempotent** (clear `ctx.root`, then rebuild), so a language change re-renders in place with no reload. Keep focus: after re-render, the lang toggle button keeps focus.
- `data.js`:
  - `export async function loadData(...names)` returns `{ people: [...], peopleById: Map, ... }`.
  - The URL is resolved with `new URL(`../../data/${name}.json`, import.meta.url)`, which works under any subpath.
  - Fetch with `{ cache: 'no-cache' }` (revalidates via ETag, because GH Pages caches for 10 min).
  - Results are memoized in a module-level Map. Use `Promise.all` for parallel loading.
  - On failure, throw `DataError(name)`. The page then renders `states.errorState()` with bilingual text and a "다시 시도 / Retry" button.
- Loading state: `states.loading()` (skeleton) is put into `#app` before awaiting data.
- `dom.js` `h(tag, attrs, ...children)`: strings become **text nodes only**. `innerHTML` is never used with data. A lint rule in check-data rejects `<` in text fields, except `bibtex` (rendered with `textContent` inside `<pre>`).
- External links (`http(s)://` other than the site) get `rel="noopener"` and `target="_blank"`, plus a visually hidden "(새 창) / (opens in new tab)".
- Image fallback: `<img loading="lazy" decoding="async" width height alt>`. On `error`, or if the `photo` field is empty, render an initials/monogram avatar (CSS-only `div.avatar[data-initial]`). There are no stock or AI faces for placeholder people.

## 4. i18n
- **State:** `localStorage['dcl-lang']` holds `'ko' | 'en'`. The `?lang=` URL parameter overrides it and is persisted (handled by the inline head script). The default is `'ko'`, and browser language is ignored (fixed decision: Korean default).
- **On change** (`setLang(l)`): set storage, `document.documentElement.lang = l`, update `?lang` via `history.replaceState` **only if** it was already present, call `applyStatic()`, dispatch `window` event `langchange`, and update `document.title` from `strings[l]['page.<page>.title'] + ' | ' + siteName[l]`.
- **Static text:** elements with `data-i18n="key"` get `textContent = t(key)`. Use `data-i18n-attr="aria-label:key;placeholder:key2"` for attributes. The Korean text inside the HTML is the source of truth for ko. `strings.ko` must contain the same keys (check-data verifies key parity between ko and en).
- **UI strings** are in `core/strings.js`: `export const STRINGS = { ko: {...}, en: {...} }`. Keys are dot-namespaced: `nav.*`, `page.<page>.*`, `filter.*`, `pub.type.<type>`, `role.<role>`, `status.<status>`, `news.type.<type>`, `a11y.*`, `state.*`, `placeholder.badge`. `t(key)` falls back to ko, then to the key itself, and in dev mode it logs `console.warn` once for a missing key.
- **Bilingual data fields** use the `LocalizedString` type, `{ "ko": string, "en": string }`. `tr(field)` returns `field[lang] || field.ko || field.en || ''`. Plain strings are allowed **only** for language-neutral fields (DOI, URLs, venue names, BibTeX, names in `name.en`). The fields listed as `L` in §8 must be objects.
- **Fallback marker:** when `tr` falls back to the other language, the element gets `lang` set to the actual language used. This is correct for screen readers.
- **Lang toggle:** `<button type="button" class="lang-toggle" aria-label="Switch to English">EN</button>`. In en it shows `한국어` with `aria-label="한국어로 보기"`. It sits in the header and is also in the mobile menu.
- **Dates:** `Intl.DateTimeFormat(lang === 'ko' ? 'ko-KR' : 'en-US', { year:'numeric', month:'long', day:'numeric' })`. Data dates are always ISO `YYYY-MM-DD` (or `YYYY-MM`, or `YYYY`). Parse them as local dates, not UTC, to avoid off-by-one errors.

## 5. URL scheme and state
| URL | Purpose |
|---|---|
| `index.html` | Home |
| `research.html?area=<area-id>&status=active` | Areas + projects, filtered |
| `project.html?id=<project-id>` | Project detail |
| `publications.html?q=&type=&area=&year=&tag=&person=&page=` | Publications list state |
| `publications.html#pub-<pub-id>` | Deep link: page computes which pagination page holds the id with *no filters*, renders it, opens its `<details>`, scrolls to it and focuses it |
| `tools.html?area=&kind=` | Tools |
| `people.html?role=<role>` | Role tab (`all` default; alumni is always a separate section) |
| `person.html?id=<person-id>` | Profile + their projects/publications (links to `publications.html?person=<id>`) |
| `news.html?type=news|event|media&year=&page=` | News list |
| `post.html?id=<news-id>` | News/event detail |
| any `?lang=en` | Forces language (shareable) |

- Multi-value facets are comma-joined (`type=journal,conference`), and values are ids or enums, never localized labels.
- State changes use `history.replaceState` for typing in search (debounced 250 ms) and `pushState` for facet and page changes. A `popstate` listener re-reads the params and re-renders.
- `url.js`: `getParams()` returns an object with arrays for facets and a number for page (clamped to `>= 1`). `setParams(obj, {push})` drops empty values and `page=1`.
- **Detail-page errors:** a missing or unknown `id` renders "항목을 찾을 수 없습니다 / Item not found" plus a link back to the list. The HTTP status remains 200 (static limitation). Set `<meta name="robots" content="noindex">` dynamically in this case.
- **Detail-page meta:** after render, set `document.title` to `"<item title> | <site name>"` and update `meta[name=description]` from `summary`.
- All internal hrefs are built as relative strings: `project.html?id=${encodeURIComponent(id)}`.

## 6. Paths, hosting, local dev
- Never use leading-slash paths in HTML, CSS or JS. CSS references images as `url('../img/...')`.
- JS data paths are resolved from `import.meta.url` (§3), so they stay correct even if a page is ever nested.
- `.nojekyll` must exist. GitHub Pages deploys from branch `main`, folder `/ (root)` of a repo whose root is `datacomm-lab/` contents. Alternatively deploy from `/docs`; then all paths are still relative and nothing changes.
- **404.html** is served by GH Pages at arbitrary depths, so relative links break there. Rules for 404.html:
  - Inline all CSS.
  - Load no external assets.
  - Compute the home link with an inline script: `var seg=location.pathname.split('/')[1]; var base=(/\.github\.io$/.test(location.hostname)&&seg&&!/\.html$/.test(seg))?'/'+seg+'/':'/';`, then set `a#home.href = base`.
  - Show bilingual text statically (both languages visible).
- **Local dev:** from the `datacomm-lab/` folder run `python -m http.server 8000` and open `http://localhost:8000/`.
- **Subpath test (required before deploy):** run the same command from the **parent** folder and open `http://localhost:8000/datacomm-lab/`. Everything must work identically, which mirrors `<user>.github.io/<repo>/`.
- **Cache:** GH Pages sets `max-age=600`. No cache-busting query strings (no build). README notes that changes can take up to 10 minutes to appear.

## 7. Search, filter, pagination (client side)
- `config.js`:
  - `PAGE_SIZE = { publications: 20, news: 12, tools: 24 }`. People and projects are not paginated.
  - `SEARCH_DEBOUNCE_MS = 250`.
  - `ROLE_ORDER = ['director','faculty','postdoc','researcher','phd','ms','undergrad','staff','collaborator']`.
  - `STATUS_ORDER = ['active','planned','completed']`.
- **normalize(s):** `s.normalize('NFKC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim()`. Hangul is safe because NFD followed by the removal of combining marks only strips Latin diacritics. Hangul jamo (U+1100–11FF) are not in that range. Recompose with `.normalize('NFC')` at the end.
- **Index:** at load, each item gets a `_search` string. It is built from **both** ko and en of title, summary, abstract and tags (labels), author display names, venue, year, and area labels. Search therefore works regardless of the UI language.
- **Query:** split on spaces. All tokens must be substrings (AND). Quoted phrases (`"social media"`) are kept as one token. Matches are not highlighted in v1.
- **Facets** (`facets.js`):
  - AND across facet groups, OR within a group.
  - Counts per value are computed on the set filtered by **all other** groups plus the query (standard faceted behavior). Values with count 0 are shown disabled unless selected.
  - Facet UI: native `<fieldset>` with checkboxes on desktop. On mobile, use `<details>` titled "필터 / Filters" with the active count. Include a "필터 초기화 / Clear filters" button and a result count line ("결과 37건 / 37 results").
  - Tags facet shows the top 15 by count, plus "더 보기 / Show all".
- **Sort:**
  - Publications: `year` desc, then `date` desc, then title (ko collation `localeCompare(…,'ko')`). Grouped under year headings (`<h2>`) within the current page.
  - News: `date` desc.
  - Projects: `STATUS_ORDER`, then `start` desc.
  - People: `ROLE_ORDER`, then `order` asc, then `name.ko`.
  - Tools: `released` desc.
  - An optional `sort` param on publications: `newest` (default) or `oldest`.
- **Pagination** (`paginate.js`): `{ page, pages, start, end, items }`. The UI is `<nav aria-label="페이지">` with Prev, numbers (window ±2 with ellipses) and Next. Each control is an `<a href="?…&page=n">`, so it is a real link and is intercepted with pushState. After a page change, move focus to the results heading and scroll it into view.
- **Empty state:** "조건에 맞는 결과가 없습니다 / No results match these filters" plus a clear-filters button.
- **Performance:** fine up to about 2,000 publications without workers. Don't optimize further.

## 8. Data files and schemas
Conventions:
- `id` is a kebab-case slug `^[a-z0-9]+(?:-[a-z0-9]+)*$`, unique per file, and **never changes** once published (URLs depend on it).
- `L` = LocalizedString `{ko, en}` (both required strings; en may be `""`, which triggers fallback).
- Dates are ISO `YYYY-MM-DD`, with `YYYY-MM` or `YYYY` allowed where noted.
- Every item may carry `"placeholder": true`. If true, cards show the badge `예시 / Example`.
- Every file is wrapped as `{ "version": 1, "items": [ ... ] }` (except site.json). This allows future metadata without breaking loaders.
- Image paths are relative to the site root (`assets/img/people/researcher-a.webp`).

### 8.1 site.json (object)
```json
{
  "version": 1,
  "placeholderMode": true,
  "name": {"ko":"데이터커뮤니케이션연구소","en":"Data Communication Lab"},
  "shortName": {"ko":"DCL","en":"DCL"},
  "tagline": L,
  "mission": L,
  "affiliation": L,
  "address": L,
  "email": "lab@example.edu",
  "phone": "",
  "mapUrl": "",
  "social": [{"kind":"github|x|youtube|linkedin|bluesky|instagram|email|rss","url":"..."}],
  "featured": {"publication":"<pub-id>","project":"<project-id>","areas":["<area-id>"]},
  "homeNewsCount": 3,
  "partners": [{"name":L,"url":"","logo":"","placeholder":true}],
  "updated":"YYYY-MM-DD"
}
```
If `placeholderMode` is true, layout.js shows a site-wide thin banner: "이 사이트의 내용은 예시입니다 / Content on this site is placeholder".

### 8.2 areas.json items
`{ id, name:L, summary:L, description:L, icon:"assets/img/areas/<id>.svg", order:int, placeholder? }`

### 8.3 projects.json items
```
{ id, title:L, summary:L (<=160 chars, plain-language), description:L[] (paragraphs),
  status:"active"|"planned"|"completed", start:"YYYY-MM", end:"YYYY-MM"|null,
  areas:[area-id], lead:[person-id], members:[person-id], funders:[{name:L,url?}],
  image:"" , imageAlt:L, links:[{label:L,url}],
  publications:[pub-id], tools:[tool-id], news:[news-id], tags:[string], featured:bool, placeholder? }
```
Reverse links (e.g. publications whose `projects` includes this id) are merged with the forward lists and de-duplicated, so editors may link from either side.

### 8.4 people.json items
```
{ id, name:{ko,en}, role: one of ROLE_ORDER, title:L (e.g. "박사과정"/"PhD Student"),
  status:"current"|"alumni", order:int (default 100),
  photo:"" (empty → monogram), bio:L, interests:[L], areas:[area-id],
  email:"", links:[{kind:"website|scholar|orcid|github|x|linkedin|cv", url}],
  joined:"YYYY", left:"YYYY"|null, currentPosition:L|null (alumni only), placeholder? }
```
Placeholder names use the form `{"ko":"연구원 A","en":"Researcher A"}` and `{"ko":"교수 A","en":"Professor A"}`, with `email: ""`.

### 8.5 publications.json items
```
{ id (e.g. "2025-researcher-a-framing"), type:"journal"|"conference"|"preprint"|"book"|"chapter"|"report"|"thesis"|"dataset"|"other",
  title: string (original language) , titleTr: L|null (optional translation),
  authors:[{ personId?:person-id, name?:string }],   // one of the two required; personId → name from people.json in current lang
  year:int, date:"YYYY-MM-DD"|"YYYY-MM"|null, venue:string, volume?, issue?, pages?,
  doi:"10.xxxx/..."|null, url:"", pdf:"", code:"", data:"",
  summary:L|null (plain-language), abstract:string|null (original language),
  areas:[area-id], projects:[project-id], tags:[tag-id], bibtex:string|null,
  featured:bool, placeholder? }
```
- `tags` use ids defined in `areas.json`? No. The tag vocabulary is a top-level `"tags"` array inside publications.json: `{ "version":1, "tags":[{"id":"misinformation","label":L}], "items":[...] }`. tools.json and news.json reuse that vocabulary by loading publications.json tags (tag ids are shared site-wide).
- If `bibtex` is null, no BibTeX tab is shown. The citation line is generated by `format.citation(pub, lang)`, APA-like: `Authors (year). Title. Venue, vol(issue), pages. https://doi.org/…`.
- Lab members in the author list are rendered as links to `person.html?id=` and bolded.

### 8.6 tools.json items
```
{ id, name:string, kind:"dataset"|"software"|"package"|"dashboard"|"codebook",
  summary:L, description:L, version:"", released:"YYYY-MM-DD", updated:"YYYY-MM-DD"|null,
  license:"", links:[{kind:"github|pypi|cran|osf|zenodo|docs|download|website", url}],
  maintainers:[person-id], areas:[area-id], publications:[pub-id], tags:[tag-id], placeholder? }
```
There are no download counts, because they can't be fetched statically without a third-party API.

### 8.7 news.json items
```
{ id (e.g. "2026-03-new-paper"), type:"news"|"event"|"media"|"award",
  date:"YYYY-MM-DD", title:L, summary:L, body:{ko:string[], en:string[]} (paragraphs, plain text),
  image:"", imageAlt:L,
  event:{ start:"YYYY-MM-DDTHH:mm", end:"…"|null, location:L, online:bool, registerUrl:"" } | null (required when type=event),
  links:[{label:L,url}], people:[person-id], projects:[project-id], publications:[pub-id], areas:[area-id],
  externalUrl:"" (if set for type=media, card links out instead of post.html), placeholder? }
```
Events with `event.start` in the future are also shown in an "다가오는 행사 / Upcoming" strip on news.html and the home page. The comparison uses the visitor's local now.

### 8.8 opportunities.json items
```
{ id, kind:"position"|"participation"|"internship", title:L, summary:L, details:L[],
  open:bool, deadline:"YYYY-MM-DD"|null, applyUrl:"", contactEmail:"", placeholder? }
```
Items whose `deadline` has passed render as closed automatically.

### 8.9 Schema files
Each `data/schema/<name>.schema.json` is JSON Schema draft 2020-12 mirroring the structures above:
- `$defs.LocalizedString = {type:object, required:[ko,en], properties:{ko:{type:string}, en:{type:string}}, additionalProperties:false}`
- `$defs.id = {type:string, pattern:"^[a-z0-9]+(?:-[a-z0-9]+)*$"}`
- `$defs.date = {type:string, pattern:"^\\d{4}(-\\d{2}(-\\d{2})?)?$"}`
- `additionalProperties: false` on items, so typos are caught.

Each data file starts with `"$schema": "./schema/<name>.schema.json"`, so VS Code validates and autocompletes while editors type. The loader ignores `$schema`.

## 9. Graceful no-JS minimum
- Header fallback `<nav>` is static, so every page is reachable.
- index.html and about.html contain their core content statically in Korean: mission, short intro, contact email/address, and the links to the main sections. These pages are useful without JS.
- List and detail pages show the static `<h1>`, the lede and a `<noscript>` bilingual message. List pages also link to the raw data (`data/publications.json`) as a last resort.
- `<details>` for abstracts/BibTeX and the mobile menu (`<details class="nav-mobile">` as the fallback) work without JS.
- Static footer copyright line.

## 10. Data validation (optional tooling, not a build)
`scripts/check-data.mjs` (Node ≥18, no dependencies) checks the following and exits 1 on errors:
- JSON parses.
- ids are unique per file and match the pattern.
- Required fields and enums.
- Every L field has `ko` non-empty.
- All cross references resolve: areas, people, projects, pubs, tools, news, tags, site.featured.
- Event items have `event`.
- Image files exist.
- `STRINGS.ko` and `STRINGS.en` have identical key sets.
- No `<` in text fields.

Warnings (not errors): `en` empty, and `placeholder: true` items still present when `placeholderMode` is false.

`.github/workflows/check-data.yml` runs `node scripts/check-data.mjs` on push and PR. It deploys nothing, because Pages serves the branch directly.

## 11. Placeholder swap procedure (README section)
1. Replace items in `data/*.json`, removing `"placeholder": true`.
2. Add photos to `assets/img/people/<id>.webp`.
3. Set `site.json.placeholderMode` to `false`.
4. Run `node scripts/check-data.mjs`.
5. Commit and push.

No HTML or JS edits are needed for content changes.

## 12. Accessibility and robustness hooks the architecture guarantees
- Each page has one `<h1>`, a skip link, `main#main`, `aria-current` on nav, and `aria-live="polite"` on `#app` for result counts. Filters are labeled fieldsets. Focus is managed after pagination and filtering.
- Every render path handles empty arrays, a missing optional field, an unknown referenced id (skipped silently, with a dev-only warning) and a fetch failure.

---

## DEPENDENCIES

- Menu area: owns the `NAV` array in `assets/js/core/nav.js` (shape `{page, href, labelKey, children?:[{href,labelKey}]}`, max one submenu level) and the matching label keys in strings.js. My default top-level set is Home/About/Research/Publications/Data & Tools/People/News/Join. If menu changes this, the static fallback `<nav>` in all 11 pages must be updated to match.
- Design/UI area: provides tokens.css, components.css classes and the original logo.svg. It must style these states: `.i18n-pending`, `.nav-fallback`, `.badge--placeholder`, `.avatar[data-initial]`, the site-wide placeholder banner, and the loading, empty and error states. I assume system fonts or self-hosted woff2 only (no Google Fonts CDN), and responsive breakpoints chosen by design. Image aspect ratios are assumed to be 1:1 for people and 16:9 for projects/news.
- Management/operations area: decides who edits JSON (via the GitHub web editor is supported because files are plain JSON with $schema autocompletion in VS Code), whether to enable the optional check-data GitHub Action, the repo name and Pages settings (branch main, root), and the content-update cadence. The site has no newsletter or donation backend. If those are wanted, they must be external links (e.g. a form URL in site.json) because there is no server.
- Assumes the repository root equals the datacomm-lab folder contents. If a /docs layout is chosen instead, nothing changes except the Pages source setting.
- Assumes no analytics or third-party embeds. If the management area wants analytics, it must be a single privacy-friendly script added to the template head by the developer, and documented.
