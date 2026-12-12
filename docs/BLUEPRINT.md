# BLUEPRINT: 데이터커뮤니케이션연구소 / Data Communication Lab website

- Version: 1.0 (2026-12-13)
- Author: supervisor (총괄), from four specialist reports in `docs/team-reports/`
- **Authority:** this document is the single source of truth for the build and the audit. Where it is silent, the specialist report for that area applies (`uiux.md`, `architecture.md`, `operations.md`, `other.md`) **unless** that report contradicts a decision here. Section 1 lists every overridden point.

## 0. Fixed decisions (not revisited)

1. Placeholder content only, clearly marked as example. No real-looking fake people: names are "연구원 A / Researcher A", "교수 A / Professor A", "졸업생 A / Alumnus A". Easy to swap later (edit JSON only).
2. Static site: HTML, CSS, vanilla JS. No build step, no framework, no CDN, no npm runtime dependency. Hosted on GitHub Pages.
3. Korean default, Korean/English toggle.
4. Output folder: `D:/alcohol studies/datacomm-lab` (= repository root = Pages root).
5. Original design. Patterns from Penn CSS Lab, NYU CSMaP and Stanford SML may be borrowed; their branding, logos, text, colours and look may not.

---

## 1. Decisions log (conflicts and gaps resolved)

| # | Conflict / gap | Positions | Decision | Reason |
|---|---|---|---|---|
| D1 | Data format | Arch/Ops/UIUX: `data/*.json` + `fetch`. Other: `data/*.js` setting `window.LAB_DATA` so `file://` works | **JSON + `fetch`.** `file://` is not supported. Provide `preview.bat` (`python -m http.server 8000`) and say so in README and ADMIN_GUIDE | 3 of 4 specs. JSON is safer for non-developers to edit in the GitHub web editor (no JS syntax), validates with a shared validator and JSON Schema, and is what Pages serves. Local preview via a one-click server is enough |
| D2 | Where the menu lives | Arch: `assets/js/core/nav.js` (JS). Ops: `data/menu.json` | **`data/menu.json`**, rendered by `assets/js/lib/layout.js` | Arch's own principle is "editors edit JSON only". Ops needs staff to hide, rename and reorder items without touching JS |
| D3 | JS architecture | Arch: ES modules + `boot.js`. Ops: classic `js/menu.js` exposing `window.DCL`. Other: `js/i18n.js` + `lang:change` event | **ES modules under `assets/js/`** with a single `boot.js`. No `window.DCL` global; modules import `i18n.js`. Language change is a `document` CustomEvent **`lang:change`** (`detail.lang`), wrapped by `onLangChange(fn)`. Breadcrumb leaf is set with `setBreadcrumbLeaf(L)` exported from `layout.js` | One module graph avoids two competing loaders. The event name comes from Other so charts and announcements use one hook |
| D4 | Inline head script vs CSP | Arch: inline language bootstrap script. Other: CSP `script-src 'self'`, no inline scripts | **External classic script `assets/js/lang-init.js`** loaded in `<head>` without `defer` (it is tiny, about 0.5 KB). CSP meta is kept on all pages except `404.html` | Keeps the no-flash language bootstrap and the strict CSP. `404.html` must be self-contained (served at any depth), so it gets its own CSP that allows `'unsafe-inline'` for its inline script and style |
| D5 | Inline styles | Area colours, chart sizes could tempt `style=""` | **No `style` attributes in HTML and no `setAttribute('style', …)`.** Use classes and `data-*` attributes (`[data-area="3"]`). If a value must be dynamic, use `el.style.setProperty('--x', v)` (CSSOM, allowed by CSP). `style-src 'self'` stays strict | CSP compliance without `'unsafe-inline'` |
| D6 | Page set and names | UIUX: `data-tools.html`, `news-item.html`, no person page. Arch: `tools.html`, `post.html`, `person.html`. Ops: tools as a section of research, `news-item.html`, privacy/accessibility as about anchors. Other: separate `privacy.html`, `accessibility.html`, optional `open-science.html` | **13 HTML files:** `index, about, research, project, data-tools, people, publications, news, news-item, join, privacy, accessibility, 404`. No `person.html` (people use a dialog plus `people.html#person-<id>`). No `open-science.html`: it is `data-tools.html#open-science`. Ethics is `about.html#ethics` | Majority names. A dialog keeps a small lab's people browsing on one page. Legal pages are separate so the footer links are stable and printable. Open science sits with the data and tools it describes |
| D7 | Top-level nav | UIUX: 6 items incl. Data & Tools + "Join us" button. Arch: 8 items. Ops: 6 items, max 4 children, Join as top-level, conditional "Join a Study" CTA | **6 top-level items** (소개, 연구, 구성원, 연구 성과, 소식, 참여) with ≤4 children each. Data & Tools is a child of 연구 and has its own page. Header CTA is the conditional **"연구 참여하기 / Join a Study"** button | Ops limit keeps the bar short in English (+30–40% length). A permanent "Join us" button would duplicate the 참여 item |
| D8 | Dropdowns vs flat nav | UIUX: flat nav, no mega-menu. Ops: dropdowns desktop, accordion mobile | **Small click-to-open disclosure dropdowns** (≤4 links, no hover-only opening) on desktop ≥1024px; **accordion** inside the mobile menu. Top-level labels are real links to the section page; a separate chevron button opens the children | ≤4 links is not a mega-menu. Click-to-open is keyboard and touch safe |
| D9 | Publications label | UIUX "논문", Ops "연구 성과" | **"연구 성과 / Publications"** | The list includes reports, preprints and chapters, not only papers |
| D10 | Language toggle | UIUX/Arch/Other: one pill button "EN" ↔ "한국어". Ops: "한국어 \| English" | **One pill button**, text `EN` in Korean mode, `한국어` in English mode, `aria-label` "Switch to English" / "한국어로 보기", `lang` attribute on the button | 3 of 4 specs; smaller in the header |
| D11 | Placeholder marking | UIUX: `isExample` + notice bar above header. Arch: `placeholder` + `placeholderMode` banner. Ops: `placeholder` + `showPlaceholderNotice`. Other: `[예시]` prefix on every text + fixed bottom-left ribbon + `noindex` | **Item field `"placeholder": true`** → `.badge--example` "예시 / Example". **`site.json.placeholderMode: true`** → `.example-notice` bar above the header (static, not fixed). **`[예시]` / `[Example]` prefix** on placeholder titles of publications, projects, news, tools, figures and on organisation, venue and outlet names (not on person names). **Static `<meta name="robots" content="noindex">`** on every page during the placeholder phase. **No fixed ribbon** | Text prefixes survive screenshots and copy-paste. A fixed ribbon is redundant with the bar and badges and risks covering focused content (WCAG 2.4.11). `noindex` must be static, because crawlers may not run JS |
| D12 | Pagination | UIUX/Other: render all, no "Load More". Arch: numbered pages (`?page=`, 20/page). Ops: news latest 12 + year selector | **No pagination anywhere in v1.** Render the full filtered list with a result count. Publications grouped by year; news filtered by category and year. Revisit when a list exceeds 300 items | Keeps Ctrl+F, print and deep links working. A small lab has far fewer than 300 items. Removes `paginate.js` and the "which page holds `#pub-id`" logic |
| D13 | Filter state in URL | UIUX/Arch: query string. Other: hash (`#type=…`) | **Query string** (`?type=journal,conference&area=…&year=…&q=…`). Hash is reserved for anchors (`#pub-<id>`, `#person-<id>`, section ids) | Ops submenu links already use `?type=` and `?category=`. Mixing state into the hash breaks anchors |
| D14 | Parameter names | Arch: news `?type=`. Ops: news `?category=` | Publications `?type= &area= &year= &q= &has= &person=`; news `?category= &year= &q=`; research `?area= &status= &q=`; data-tools `?kind= &access=`; people `?role=` | Menu children use these exact names |
| D15 | Facet UI | UIUX: `button[aria-pressed]` chips, 3 facets. Arch: checkboxes, tag facet top 15, zero-count disabled | **Chips = `<button class="chip" aria-pressed>` inside `<fieldset><legend>`.** Publications facets: type, area, year (`<select>`), plus "데이터 공개 / Has data" and "코드 공개 / Has code" toggles. **Tags are not a facet in v1**; they are searchable and shown on items. Each chip shows its count; **zero-count values are hidden unless selected** | Small lab → small facet set (UIUX). Hiding zero values avoids disabled controls |
| D16 | Live regions | Arch: `aria-live` on the whole `#app`. Other: one shared `#a11y-status` | **One shared `<div id="a11y-status" class="visually-hidden" role="status" aria-live="polite">` per page. `#app` is NOT a live region** | A live `#app` would read the whole re-rendered list aloud after every filter or language change |
| D17 | Project status enum | Arch/UIUX: `active/planned/completed`. Other: `ongoing`. Ops: `active/completed` | Data value **`active` \| `planned` \| `completed`**. Labels: 진행 중 / Ongoing (●), 예정 / Planned (○), 완료 / Completed (✓) | Text + shape, never colour alone |
| D18 | Research data split | Ops: one `research.json` (areas + projects + tools). Arch: separate files | **Separate `areas.json`, `projects.json`, `tools.json`** | Smaller diffs, fewer merge conflicts, one record type per file |
| D19 | Opportunities | Ops: `site.json.recruiting` + `participate.json`. Arch: `opportunities.json` | **One `opportunities.json`** with `kind: "position" \| "study"`; shared `open`, `closes` logic. Recruiting state is **computed** (any open position with `closes ≥ today` or `closes: null`). `site.json.recruiting` is dropped | One closing-date rule, one template, nothing to forget to switch off |
| D20 | Publication record | Arch: `title` string + `titleTr`, authors `[{personId}|{name}]`, optional `bibtex`. Ops: `title{ko,en}`, authors mixed array. Other: `authors` ids + separate `externalAuthors` (loses author order), BibTeX generated | **`title: L` + `lang` (original language).** **`authors: [{ "person": id } \| { "name": string }]`** (order preserved). **`summary: L` required.** BibTeX and APA are **generated** by `cite.js`; optional `bibtexOverride` string. Flags `openAccess`, `preregistration`, `data`, `code` drive badges | Keeps author order; plain summary is the content differentiator; generated citations avoid typos |
| D21 | Tag vocabulary | Arch: inside publications.json. Other: `data/tags.js` | **`data/tags.json`** shared by publications, tools and news | One vocabulary file, JSON like the rest |
| D22 | Wrapper key | Arch `version`, Ops `schemaVersion` | **`schemaVersion: 1`** on every data file | Ops validator and templates already use it |
| D23 | People roles | Arch, Ops and UIUX tabs differ | Role enum: `director, faculty, postdoc, researcher, staff, phd, ms, undergrad, collaborator`; `status: current \| alumni`. **Tabs** map roles to groups (§5.6). Tab state in `?role=` | Covers every spec's roles; tabs stay at 7 |
| D24 | News categories | UIUX: news/media/event/award. Ops: news/event/media. Other: award/talk/paper/media/lab | **`news \| event \| media \| award`** | Union of the two specs that drive UI; talks and papers are `news` |
| D25 | Join page anchors | UIUX: `#students #positions #partners`. Ops: `#positions #participate #collaborate #newsletter` | **`#students #positions #participate #collaborate #newsletter`** | Covers all four audiences and the newsletter link |
| D26 | Validation tooling | Arch: `scripts/check-data.mjs`. Ops: `scripts/validate-core.js` shared by CI (`validate.mjs`) and browser (`admin/check.html`) | **Ops version.** JSON Schemas in `data/schema/` are an editor aid (P2), not the source of truth | Non-developers can run the browser checker; one rule set for CI and browser |
| D27 | Header height / scroll offset | UIUX: `scroll-margin-top: 88px`. Other: `--header-h` + `scroll-padding-top` | **`--header-h: 64px` (72px ≥1024px) + example-notice is not sticky; `html { scroll-padding-top: calc(var(--header-h) + 16px) }`** | One rule handles anchors and focus (2.4.11) |
| D28 | Viz colours vs brand | Other proposed separate viz palette (`#0F6E8C` etc.) | **Viz tokens alias brand tokens:** `--viz-ink: var(--c-ink)`, `--viz-muted: var(--c-border-strong)`, `--viz-accent: var(--c-primary)`, `--viz-accent-2: var(--c-accent)`, `--viz-grid: var(--c-border)`. `--focus` = `--c-focus` | One coherent identity; all values already pass the contrast targets |
| D29 | Fonts | UIUX: `system-ui` first. Other: "Pretendard" first (local only) | **`"Pretendard", system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "맑은 고딕", "Noto Sans KR", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`.** No web font download | Uses Pretendard only if installed; zero font bytes |
| D30 | KO line height | UIUX 1.75, Other 1.7 | **1.75** | UIUX owns typography |
| D31 | Date display | UIUX mono compact; Arch/Other Intl long | **Cards and lists:** compact mono `2026.03.14` / `14 Mar 2026`. **Detail pages and event blocks:** `Intl.DateTimeFormat` long (`2026년 3월 14일` / `March 14, 2026`). Always inside `<time datetime>`. Parse ISO as local date | Dense lists stay scannable; details stay readable |
| D32 | Email | Other: obfuscated via JS. Others: plain mailto | **Plain `mailto:`**, placeholder address on a reserved domain: `lab@example.org` | The address is in public JSON anyway, so obfuscation adds nothing. `example.ac.kr`/`example.edu` are not reserved domains |
| D33 | Newsletter | UIUX: mailto. Ops: external URL in `site.json`. Other: none by default | `site.json.newsletter { url, visible:false }`. When hidden, `join.html#newsletter` and the footer show a mailto link "메일로 소식 받기 신청" with subject "[소식 구독]" | No backend, no third-party form by default; ops can switch it on |
| D34 | robots.txt and sitemap on a project subpath | Other and Ops rely on `robots.txt` (`Disallow: /admin/`) | **Keep `robots.txt` and `sitemap.xml`**, but note that crawlers only read `robots.txt` at the **host root**, so at `user.github.io/datacomm-lab/` it is ignored. Real protection = `<meta name="robots" content="noindex">` on every page during placeholder phase, and permanently on `admin/check.html` | Gap found by supervisor |
| D35 | Item-level JSON-LD during placeholder phase | Other gated only People/News | **All item-level JSON-LD (ScholarlyArticle, NewsArticle, Person) is skipped while `placeholderMode` is true.** The static `ResearchOrganization` block stays | Placeholder papers are as fake as placeholder people |
| D36 | hreflang | Other: add if `?lang=en` exists | **No hreflang in v1.** `?lang=en` is a share convenience; canonical always points to the parameter-free URL | Crawlers get Korean HTML on both URLs; no separate EN content to index |
| D37 | Request budget | Other: ≤20 requests; Arch: ~30 small modules | Module set is **consolidated** (§6). Budget: **≤30 requests per page, ≤80 KB JS, ≤40 KB CSS** uncompressed, all same-origin | GH Pages serves HTTP/2; consolidating keeps the count reasonable |
| D38 | Static home/about content vs JSON | Arch wanted core content static for no-JS | Mission, intro, values, history, director's note, contact and press topics live in **`site.json`** and are rendered by JS. HTML holds a short static Korean fallback (mission sentence + email + section links) inside `#app`, which JS replaces | Editors change text in one place; no-JS visitors still get the essentials |
| D39 | Long legal prose bilingual | Not specified | **`privacy.html` and `accessibility.html` hold both languages statically** in `<section data-lang-block="ko" lang="ko">` and `<section data-lang-block="en" lang="en">`; CSS shows the one matching `html[lang]` | Works without JS, no huge string table |
| D40 | Licence | Other proposed MIT (code) + CC BY 4.0 (content) | Ship `LICENSE` (MIT) and `LICENSE-content.md` (CC BY 4.0) **as a proposed default, marked "연구소 승인 필요 / needs lab approval"** in `docs/LAUNCH.md` | A licence is the lab's legal choice; the default is reasonable |
| D41 | Person detail | Arch `person.html`; UIUX dialog | **`<dialog class="person-dialog">`** on `people.html`, deep link `#person-<id>`, link "이 연구자의 성과 보기" → `publications.html?person=<id>` | Same capability with one page |
| D42 | Recruitment band text | UIUX: site flag. Ops: computed | Home band shows "함께 연구할 사람을 찾습니다" + open positions count when any position is open; otherwise "상시 지원 안내 / General inquiries" + mailto | Computed (D19) |
| D43 | Home stat tiles | Other wants 3 computed stat tiles; UIUX fixed section order has none | Stat tiles (진행 중 연구 / 연구 성과 / 공개 데이터·도구) go **inside the hero, below the buttons**, values computed at runtime, no count-up animation | Adds proof without a new section |
| D44 | Penn-style "founder quote" | Other: avoid; UIUX: director's note on about | Director's note on `about.html#director` only, attributed "연구소장 (예시)"; no quote on home | Placeholder quotes on the home page would read as fake endorsements |

---

## 2. Sitemap and navigation

### 2.1 Pages

| File | `body[data-page]` | `body[data-section]` | Purpose |
|---|---|---|---|
| `index.html` | `home` | `home` | Homepage |
| `about.html` | `about` | `about` | Overview, mission, values, history, director's note, ethics, contact, press |
| `research.html` | `research` | `research` | Projects (filterable) + research areas |
| `project.html?id=` | `project` | `research` | Project detail |
| `data-tools.html` | `data-tools` | `research` | Data & tools cards + open-science principles |
| `people.html` | `people` | `people` | Members by role, alumni, person dialog |
| `publications.html` | `publications` | `publications` | All outputs, search + facets |
| `news.html` | `news` | `news` | News, events, media, awards |
| `news-item.html?id=` | `news-item` | `news` | News detail |
| `join.html` | `join` | `join` | Students, positions, studies, collaboration, newsletter |
| `privacy.html` | `privacy` | — | Privacy notice |
| `accessibility.html` | `accessibility` | — | Accessibility statement |
| `404.html` | `404` | — | Not found (self-contained) |

`data-page` selects the JS module (`assets/js/pages/<data-page>.js`). `data-section` equals the top-level menu `id` and drives `aria-current` and breadcrumbs.

### 2.2 Header navigation (`data/menu.json → header`, array order = display order)

| id | ko | en | href | Children (ko / en → href) |
|---|---|---|---|---|
| `about` | 소개 | About | `about.html` | 연구소 개요 / Overview → `about.html#overview` · 비전과 미션 / Mission → `about.html#mission` · 연구소장 인사말 / Director's message → `about.html#director` · 오시는 길 / Location & contact → `about.html#contact` |
| `research` | 연구 | Research | `research.html` | 프로젝트 / Projects → `research.html#projects` · 연구 분야 / Research areas → `research.html#areas` · 데이터·도구 / Data & tools → `data-tools.html` · 열린 과학 / Open science → `data-tools.html#open-science` |
| `people` | 구성원 | People | `people.html` | 연구진 / Team → `people.html#team` · 졸업생 / Alumni → `people.html#alumni` |
| `publications` | 연구 성과 | Publications | `publications.html` | 학술지 논문 / Journal articles → `publications.html?type=journal` · 학술대회 발표 / Conference papers → `publications.html?type=conference` · 보고서 / Reports → `publications.html?type=report` |
| `news` | 소식 | News | `news.html` | 연구소 소식 / Lab news → `news.html?category=news` · 행사 / Events → `news.html?category=event` · 언론 보도 / In the media → `news.html?category=media` · 수상 / Awards → `news.html?category=award` |
| `join` | 참여 | Get involved | `join.html` | 대학원 진학 / Prospective students → `join.html#students` · 연구원 모집 / Open positions → `join.html#positions` · 연구 참여 / Join a study → `join.html#participate` · 협력 문의 / Collaborate → `join.html#collaborate` |

English labels use sentence case (Other §1.1).

- **CTA** (`menu.json → cta`): "연구 참여하기 / Join a study" → `join.html#participate`. Shown only if `cta.visible` AND `site.json.participation.showHeaderCta` AND at least one open study exists.
- **Language toggle:** outside menu data (D10).
- **Limits:** ≤6 top-level, ≤4 children, depth ≤2 (validator fails otherwise).
- **Static fallback nav** in every HTML file (identical on all pages, Korean): 홈, 소개, 연구, 구성원, 연구 성과, 소식, 참여. JS replaces it; if `menu.json` fails, it stays.

### 2.3 Footer (`menu.json → footer` + `site.json`)

Four columns at ≥1024px, 2 at md, 1 on mobile:
1. **Brand:** inverted logo mark, name ko/en, mission one-liner, affiliation "[예시] ○○대학교 ○○학과".
2. **연구소 / The lab:** 연구소 개요 · 구성원 · 연구 윤리 (`about.html#ethics`) · 오시는 길
3. **연구 / Our work:** 프로젝트 · 연구 성과 · 데이터·도구 · 소식
4. **함께하기 / Get involved:** 연구원 모집 · 연구 참여 · 협력 문의 · 소식 받기 (newsletter or mailto, D33)

Bottom area (identical on all pages, satisfies WCAG 3.2.6 Consistent Help):
- Contact line: address (placeholder) · `mailto:` email · "오시는 길" link.
- Utility row (`menu.json → utility`): 개인정보 처리 안내 / Privacy → `privacy.html` · 웹 접근성 / Accessibility → `accessibility.html` · GitHub (external, `visible:false` by default).
- Licence line (D40).
- Placeholder disclaimer while `placeholderMode`: "이 사이트의 인물·논문·수치는 예시입니다 / People, papers and figures on this site are examples."
- `© {year} 데이터커뮤니케이션연구소 · Data Communication Lab` (year from JS, static fallback "2026") and "최종 업데이트 / Last updated" `site.json.updated` in mono.

### 2.4 Breadcrumbs

`<nav id="breadcrumb" aria-label="현재 위치 / Breadcrumb"><ol>…</ol></nav>` inside `.page-hero`, built from menu data. Not on `index.html` or `404.html`.
- Section page: `홈 › 연구 성과`. With a query or hash matching a child href: `홈 › 연구 성과 › 학술지 논문`.
- Detail pages: `홈 › 연구 › {project title}`, `홈 › 소식 › {news title}`, leaf set with `setBreadcrumbLeaf(L)`; titles cut at 40 characters + "…".
- `data-tools.html`: `홈 › 연구 › 데이터·도구`. Privacy/accessibility: `홈 › 개인정보 처리 안내`.
- Last item `aria-current="page"`, separator `›` from CSS `::before`.

---

## 3. Design tokens and visual identity

**Concept "Signal & Clarity"** (UIUX §1): ink-on-white, one data colour (teal), one signal colour (coral, ≤5% of a screen), monospace for data details, original "signal bars" logo mark (3 ascending rounded bars, the third coral). No photos anywhere in v1.

### 3.1 `assets/css/tokens.css` (complete list; values are binding)

```css
:root {
  /* colour */
  --c-ink:#0F2A3D; --c-text:#1B2730; --c-muted:#4A5A66;
  --c-primary:#0B6E75; --c-primary-hover:#08565C; --c-primary-soft:#E6F3F3;
  --c-accent:#C2410C; --c-accent-soft:#FFF1EA;
  --c-surface:#F4F7F8; --c-bg:#FFFFFF; --c-border:#D5DDE2; --c-border-strong:#6E808C;
  --c-focus:#1D5FD1; --c-focus-on-dark:#7FB2FF;
  --c-footer-text:#C9D6DE; --c-footer-muted:#9FB3C0; --c-footer-link:#5EC4C9; --c-footer-accent:#F28B5B;
  --c-example:#7A4E00; --c-example-bg:#FFF6D6; --c-success:#1E7A46;
  --area-1:#0B6E75; --area-2:#C2410C; --area-3:#4338CA; --area-4:#5F6B00; --area-5:#9D174D; --area-6:#1F6FB2;
  /* viz (D28) */
  --viz-ink:var(--c-ink); --viz-muted:var(--c-border-strong); --viz-accent:var(--c-primary);
  --viz-accent-2:var(--c-accent); --viz-grid:var(--c-border);
  /* type (D29) */
  --font-sans:"Pretendard", system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "맑은 고딕", "Noto Sans KR", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
  --font-mono:ui-monospace, "SFMono-Regular", "D2Coding", Consolas, "Liberation Mono", Menlo, monospace;
  --fs-display:clamp(2rem, 1.4rem + 2.6vw, 3.25rem);
  --fs-h1:clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem);
  --fs-h2:clamp(1.375rem, 1.2rem + 0.8vw, 1.75rem);
  --fs-h3:1.1875rem; --fs-body:1rem; --fs-small:0.875rem; --fs-xs:0.8125rem;
  --lh-ko:1.75; --lh-en:1.6; --lh-heading:1.3; --measure:68ch;
  /* space */
  --sp-1:4px; --sp-2:8px; --sp-3:12px; --sp-4:16px; --sp-5:24px; --sp-6:32px; --sp-7:48px; --sp-8:64px; --sp-9:96px;
  /* shape */
  --radius-sm:6px; --radius-md:12px; --radius-pill:999px;
  --shadow-1:0 1px 2px rgba(15,42,61,.06), 0 4px 12px rgba(15,42,61,.06);
  /* layout */
  --container:1200px; --header-h:64px;
}
@media (min-width:1024px){ :root{ --fs-body:1.0625rem; --header-h:72px; } }
```

Contrast figures for every pair are in `team-reports/uiux.md §2.1` and are binding. Rules: colour is never the only cue; focus ring is an offset outline so it never sits on teal; no dark mode in v1.

### 3.2 Typography rules
Weights 400/600/700 only. `body { word-break: keep-all; overflow-wrap: anywhere; }`. `:lang(ko)` line-height 1.75, `:lang(en)` 1.6, headings 1.3. No letter-spacing on Korean; English uppercase labels `letter-spacing: .04em`. Prose and abstracts max `--measure`.

### 3.3 Breakpoints (min-width, mobile first)
`sm 480px` (people 2 cols) · `md 768px` (cards 2 cols, container padding 32px) · `lg 1024px` (desktop nav, cards 3 cols, people 4 cols) · `xl 1280px` (container stays 1200px).

### 3.4 Components
All of `team-reports/uiux.md §3` applies (skip link, example notice, header, buttons, focus and states table, cards `--news/--project/--person/--tool/--path`, chips, tabs, `.disclosure`, badges, `.section-head`, footer, icon sprite, hero SVG, CSS pattern thumbnails), with these overrides:
- Header right side: conditional CTA (D7) + language toggle; no permanent "Join us" button.
- Desktop nav has disclosure dropdowns (D8): `<button class="nav__sub-toggle" aria-expanded aria-controls>` next to each top-level link; Esc closes, focus returns to the button, click outside closes.
- Status pill glyphs: ● 진행 중 / Ongoing, ○ 예정 / Planned, ✓ 완료 / Completed (D17).
- Extra badges: `.badge--oa` 오픈 액세스 / Open access, `.badge--data` 데이터 / Data, `.badge--code` 코드 / Code, `.badge--prereg` 사전등록 / Preregistered; tool access chip 공개 / Open, 요청 시 / On request, 제한 / Restricted (text + icon).
- `.badge--example` text "예시 / Example" shown in the active language ("예시" or "Example").
- States to style (from Arch): `.i18n-pending`, `.nav-fallback`, `.avatar[data-initial]`, `.skeleton`, `.empty-state`, `.error-state`, `.example-notice`.
- Charts (`.chart`, `.chart__title`, `.chart__table`, `.chart__source`) and `.stat` tiles (Other §2).
- Avatars: initials in a 96px circle (`.avatar`), background = 12% tint of the person's primary area colour via `[data-area]`, ink initials, `aria-hidden="true"`.

### 3.5 Motion
Transitions on colour/background/border/shadow only, 150ms. No parallax, carousels, scroll reveals, count-ups, autoplay. Chart bars do not animate. Reduced motion:
```css
@media (prefers-reduced-motion: reduce){ *,*::before,*::after{ transition:none!important; animation:none!important; scroll-behavior:auto!important; } }
```

### 3.6 Original assets to create
`assets/img/logo.svg` (mark), `favicon.svg` (mark on white), `icons.svg` (sprite of original 24px line icons: search, menu, close, chevron, external, mail, github, rss, copy, check, calendar, location, data, code, document, people, area icons ×6, path icons ×4), `hero-signal.svg` (scatter of ink dots → ascending teal bars with one coral bar, 4:3, decorative). All drawn originally; nothing traced from reference sites.

---

## 4. Page-by-page layouts

Common frame on every page except 404, in this order:
`a.skip-link` → `.example-notice` (if placeholder mode) → `header#site-header` (sticky) → `main#main[tabindex=-1]` starting with `.page-hero` (breadcrumb, `h1`, lede ≤60ch; home has the hero instead) → `div#app` → `footer#site-footer` → `div#a11y-status`.

### 4.1 `index.html`
1. **Hero** (7/12 text, 5/12 `hero-signal.svg` at ≥1024; stacked on mobile, illustration ≤320px tall). Eyebrow mono "DATA · COMMUNICATION · SOCIETY"; h1 from `site.tagline` (example "데이터를 사회가 이해할 수 있는 이야기로" / "Turning data into understanding"); lede = `site.mission`; buttons primary "연구 둘러보기 / Explore research" → `research.html`, secondary "참여하기 / Get involved" → `join.html`; **3 stat tiles** (D43): active projects, publications, open data & tools (count of tools with `access: "open"`).
2. **어떤 분이신가요? / Find your path** — 4 `.card--path`: 진학 희망자 / Prospective students → `join.html#students`; 연구자 / Researchers → `publications.html`; 언론·시민 / Press & public → `about.html#press`; 협력기관 / Partners & funders → `join.html#collaborate`.
3. **Featured research** (`site.featured.project`) on `--c-primary-soft`: area marker, status pill, title, "쉽게 말하면 / In plain words" (`project.summary`), "프로젝트 보기 →"; right side: the project's `figure` rendered by `charts.js` (falls back to the hero-style SVG if none).
4. **Research areas**: tiles (2 cols mobile, 3 at lg) with 4px area colour bar, icon, name, summary, "프로젝트 n건" (mono) → `research.html?area=<id>`.
5. **최근 소식 / Latest news**: pinned item (max 1) + newest, 3 `.card--news` total; "전체 보기 →" `news.html`. If an upcoming event exists, a one-line "다가오는 행사" strip above the cards.
6. **최근 성과 / Recent publications**: 3 newest, compact rows (type badge, title link → `publications.html#pub-<id>`, authors, venue, year).
7. **데이터·도구 / Open data & tools**: 2 newest `.card--tool` + "모든 자료의 이용 조건은 각 항목에 표시됩니다".
8. **Recruitment band** (D42) on `--c-accent-soft`, `.btn--accent` → `join.html#positions`.

### 4.2 `about.html`
Sticky in-page TOC (3/12 at ≥1024, hidden below) + 68ch content. Sections with these ids, in order: `#overview` (intro paragraphs + 3 value points with icons), `#mission`, `#history` (timeline, mono years), `#director` (quote block, left teal bar, attribution from `site.director.personId` name + "(예시)"), `#ethics` (IRB statement "[예시] IRB 승인번호 0000-000", de-identification, voluntary withdrawal, participant contact), `#contact` (address, email, static map placeholder box with text, outbound "지도에서 보기 ↗" only if `site.mapUrl`), `#press` (press email, expert topics list from `site.pressTopics`, link to `publications.html` "쉬운 요약 모음").

### 4.3 `research.html`
- `#projects`: filter bar (area chips with colour markers, status chips, search); grid of `.card--project` (1/2/3 cols). Sort: active, planned, completed; then `start` desc. Completed projects collapse into `<details>` "완료된 프로젝트 / Completed (n)" when no status filter is active.
- Project card: area marker, status pill, `.badge--example`, title (→ `project.html?id=`), `summary`, "연구 질문" line (`question`), meta row (period mono, up to 4 initials avatars "+n"), outputs count "성과 3 · 데이터 1".
- `#areas`: one block per area (`#area-<id>`), description + linked projects.
- Note under areas linking to `data-tools.html#open-science`.

### 4.4 `project.html?id=`
Breadcrumb; area marker, status pill, h1, period. Two columns at ≥1024 (8/12 main, 4/12 sticky aside).
Main: "쉽게 말하면 / In plain words" box (`summary`), 연구 질문 / Research question, 방법 / Method, 상세 / Details (`description` paragraphs), key figure (`figure` via `charts.js`), 결과물 / Outputs (publications, tools, news — forward + reverse links, de-duplicated).
Aside: 참여 연구진 (mini rows → `people.html#person-<id>`), 기간, 지원 / Funding, 관련 분야 chips.
Unknown or missing id → `.empty-state` "항목을 찾을 수 없습니다 / Item not found" + link back, and inject `<meta name="robots" content="noindex">`. On success set `document.title` and meta description.

### 4.5 `data-tools.html`
Filter chips by kind and access; grid of `.card--tool` (2 cols at md): kind label, name, summary, mono meta (version, release date, license), access chip, links (GitHub ↗, 문서/Docs, DOI ↗ — only if present), maintainers, related publications, "인용 방법 / How to cite" disclosure (APA + BibTeX generated, Copy button). No download counts.
`#open-science`: 4 principles (사전등록, 데이터·코드 공개, 개방형 출판, 재현 가능성), each heading + one sentence; preregistration policy paragraph; "이용 원칙 / Use & license" prose.

### 4.6 `people.html`
- Tabs (WAI-ARIA, arrow keys, `?role=`): 전체 / All, 교수진 / Faculty (`director, faculty`), 연구원 / Researchers (`postdoc, researcher, staff`), 대학원생 / Graduate students (`phd, ms`), 학부연구생 / Undergraduate RAs (`undergrad`), 협력연구자 / Collaborators (`collaborator`), 동문 / Alumni (`status: alumni`).
- `#team`: `.card--person` grid (2/3/4 cols); All view grouped by role group with h2 each. Sort by role order, `order`, then `name.ko`.
- `#alumni`: list rows (name, degree/years, current position), stacked on mobile.
- Card opens `<dialog class="person-dialog">` (bio, interests, areas, links, email, up to 5 recent publications, "전체 성과 보기 →" `publications.html?person=<id>`). Esc closes; focus moves into the dialog and returns to the card; `#person-<id>` opens it on load and is set while open. Fallback if `HTMLDialogElement` is missing: inline expanded section.

### 4.7 `publications.html`
- Filter bar: search (250ms debounce), type chips, area chips, year `<select>` (전체, each year, "이전 / Earlier" for >5 years back), toggles Has data / Has code, sort `<select>` 최신순 / Newest (default), 오래된순 / Oldest, 제목순 / Title. Result count `총 24건 중 8건` (announced via `#a11y-status`), "필터 초기화" only when active. Active filters also shown as removable tokens. Mobile <768: facets inside `<details class="filter-panel">` "필터 / Filters (n)". `?person=` shows a dismissible token "연구원 A의 성과".
- List grouped by year (`h2` mono, sticky below header on desktop).
- `<article class="pub" id="pub-<id>">`: row 1 type badge, `.badge--example`, `.badge--new` (≤30 days); title h3 (link to DOI/URL if present); authors (lab members bold, linked to `people.html#person-<id>`); venue (italic) + year; **"쉽게 말하면 / In plain words" summary always visible**; badges OA/Data/Code/Prereg; link row DOI ↗ · PDF · 코드 · 데이터 (only if present); disclosures 초록 / Abstract (if present) · 인용 / Cite (APA + BibTeX `<pre>` + Copy); area chips linking to `?area=`.
- Deep link `#pub-<id>`: clear filters if the item is hidden, open its Cite/Abstract disclosure, scroll, focus the article (`tabindex=-1`).
- No pagination (D12).

### 4.8 `news.html`
Upcoming events strip at top (events with `event.start ≥ now`): date block (mono day/month), title, location, online flag. Then category chips (소식, 행사, 언론 보도, 수상), year `<select>`, search; grid of `.card--news` (1/2/3 cols), newest first. Past events stay in the grid. `media` items with `externalUrl` link out (↗ + outlet name "[예시] OO일보").

### 4.9 `news-item.html?id=`
68ch column: category label, h1, date (long), byline (author person name), event block if event (date/time range, location, online, register link ↗), body paragraphs, related project/publication/people links, "← 소식 목록". Not found handling as §4.4.

### 4.10 `join.html`
Sticky sub-nav chips: 대학원 진학 · 연구원 모집 · 연구 참여 · 협력 문의 · 소식 받기.
- `#students`: "지원 전에 알아두세요" checklist; 3 numbered steps (관심 분야 확인 → 이메일 문의 (CV·관심 연구) → 면담); FAQ disclosures (from `site.faq`); testimonial block attributed "연구원 B (예시)"; link to alumni.
- `#positions`: open position cards (title, type, summary, deadline mono with coral "마감 임박" badge when ≤14 days, apply mailto/URL). Empty: "현재 모집 중인 자리가 없습니다" + general inquiries mailto.
- `#participate`: open study cards (title, audience, duration, reward, IRB no., closes, external link labelled "외부 사이트 ↗ / External site"). Fixed sentence: "참여는 자발적이며 언제든 중단할 수 있습니다 / Participation is voluntary and you can stop at any time." Empty: "현재 모집 중인 연구가 없습니다 / No studies are recruiting right now" + newsletter prompt.
- `#collaborate`: 3 icon points, partner types as text (no logos), mailto with subject "[협력 문의]".
- `#newsletter`: D33.

### 4.11 `privacy.html`, `accessibility.html`
Static bilingual blocks (D39). Privacy sections: 수집 정보(없음) / What we collect (nothing), 로컬 저장소(`dcl-lang`) / Local storage, 외부 링크 / External links, 연구 참여(IRB) / Research participation, 문의 / Contact, 최종 수정일 / Last updated. Accessibility: target WCAG 2.2 AA, measures taken, known limitations (placeholder data; chart tables are summary-level), how to report (email, response within 5 working days), last review date.

### 4.12 `404.html`
Self-contained: inline CSS and script, no external assets, own CSP (D4). Both languages visible. Home link computed by the Arch §6 snippet; links to `publications.html` and the 6 sections built from the same base.

---

## 5. File structure

```
datacomm-lab/
├─ index.html about.html research.html project.html data-tools.html people.html
├─ publications.html news.html news-item.html join.html privacy.html accessibility.html 404.html
├─ .nojekyll  robots.txt  sitemap.xml  preview.bat
├─ README.md            # developers: structure, module contracts, local/subpath test, before-launch list
├─ ADMIN_GUIDE.md       # editors (Korean, English headings): outline in team-reports/operations.md §11
├─ LICENSE  LICENSE-content.md   # D40 (needs lab approval)
├─ assets/
│  ├─ css/ tokens.css base.css components.css pages.css print.css
│  ├─ img/ logo.svg favicon.svg icons.svg hero-signal.svg
│  │       og/ (og-default.png, P2)  people/ projects/ news/  (empty, .gitkeep)
│  └─ js/
│     ├─ lang-init.js          # classic, sync in <head>: lang resolve, .js class, i18n-pending (D4)
│     ├─ boot.js               # module entry: i18n, layout, dynamic import of pages/<data-page>.js
│     ├─ lib/
│     │  ├─ config.js          # ROLE_ORDER, ROLE_GROUPS, STATUS_ORDER, SEARCH_DEBOUNCE_MS=250, storage key
│     │  ├─ strings.js         # UI strings {ko:{}, en:{}} (identical key sets)
│     │  ├─ i18n.js            # getLang, setLang, t, tr, applyStatic, onLangChange, formatDate
│     │  ├─ data.js            # loadData(...names) → items + byId Maps; memoized; DataError
│     │  ├─ dom.js             # h(), clear(), externalLink(), announce()
│     │  ├─ url.js             # getParams(), setParams(obj,{push}), href builders
│     │  ├─ list.js            # normalize, buildIndex, match, facet counts, filter, sort
│     │  ├─ cite.js            # APA + BibTeX generation
│     │  ├─ layout.js          # header, mobile menu, dropdowns, footer, breadcrumb, notice, CTA
│     │  ├─ components.js      # cards, badges, chips, filter bar, states, dialog helpers
│     │  └─ charts.js          # renderBar/Line/Dot/Stat (loaded only by home & project)
│     └─ pages/ home.js about.js research.js project.js data-tools.js people.js
│               publications.js news.js news-item.js join.js static.js (privacy, accessibility)
├─ data/
│  ├─ site.json menu.json areas.json projects.json people.json publications.json
│  ├─ tags.json tools.json news.json opportunities.json figures.json
│  └─ schema/ *.schema.json    # P2 editor aid (D26)
├─ admin/ check.html  templates/ person.json alumni-update.json publication.json news.json
│                    event.json media.json study.json position.json project.json tool.json menu-item.json
├─ scripts/ validate-core.js validate.mjs
├─ .github/ CODEOWNERS pull_request_template.md
│           ISSUE_TEMPLATE/ news-request.yml publication-add.yml profile-update.yml study-recruit.yml menu-change.yml
│           workflows/validate.yml
└─ docs/ BLUEPRINT.md QA.md LAUNCH.md team-reports/{uiux,architecture,operations,other}.md
```

All paths are relative (no leading `/`) in HTML, CSS and JS. CSS images use `url('../img/…')`. JS data URLs: `new URL('../../data/' + name + '.json', import.meta.url)`.

### 5.1 HTML page template (all pages except 404)

```html
<!doctype html>
<html lang="ko" class="no-js">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; font-src 'self'; frame-src 'none'; object-src 'none'; base-uri 'self'; form-action 'none'">
  <meta name="referrer" content="strict-origin-when-cross-origin">
  <meta name="robots" content="noindex"><!-- PLACEHOLDER PHASE: remove at launch -->
  <title>연구 | 데이터커뮤니케이션연구소</title>
  <meta name="description" content="(≤150자, page-specific Korean)">
  <link rel="canonical" href="https://example.github.io/datacomm-lab/research.html">
  <!-- OG/Twitter block: team-reports/other.md §4.1; theme-color #0F2A3D -->
  <link rel="icon" href="assets/img/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="assets/css/tokens.css">
  <link rel="stylesheet" href="assets/css/base.css">
  <link rel="stylesheet" href="assets/css/components.css">
  <link rel="stylesheet" href="assets/css/pages.css">
  <link rel="stylesheet" href="assets/css/print.css" media="print">
  <script src="assets/js/lang-init.js"></script>
  <script type="module" src="assets/js/boot.js"></script>
  <script type="application/ld+json">{ "@context":"https://schema.org", "@type":"ResearchOrganization", "...": "see §8.2" }</script>
</head>
<body data-page="research" data-section="research">
  <a class="skip-link" href="#main" data-i18n="a11y.skip">본문 바로가기</a>
  <div id="example-notice"></div>
  <header id="site-header" class="site-header">
    <a class="brand" href="index.html">데이터커뮤니케이션연구소</a>
    <nav class="nav-fallback" aria-label="주 메뉴">
      <a href="index.html">홈</a> <a href="about.html">소개</a> <a href="research.html">연구</a>
      <a href="people.html">구성원</a> <a href="publications.html">연구 성과</a>
      <a href="news.html">소식</a> <a href="join.html">참여</a>
    </nav>
  </header>
  <main id="main" tabindex="-1">
    <div class="page-hero">
      <nav id="breadcrumb" aria-label="현재 위치"></nav>
      <h1 data-i18n="page.research.title">연구</h1>
      <p class="lede" data-i18n="page.research.lede">…</p>
    </div>
    <div id="app">
      <noscript><p class="noscript">JavaScript를 켜면 목록이 표시됩니다 / Enable JavaScript to view this list. <a href="data/projects.json">data/projects.json</a></p></noscript>
    </div>
  </main>
  <footer id="site-footer" class="site-footer"><p>© 2026 데이터커뮤니케이션연구소 · Data Communication Lab</p></footer>
  <div id="a11y-status" class="visually-hidden" role="status" aria-live="polite"></div>
</body>
</html>
```

`lang-init.js` = Arch §2 inline script, moved to a file, plus `document.documentElement.classList.replace('no-js','js')`. CSS: `.i18n-pending #site-header, .i18n-pending main, .i18n-pending #site-footer { visibility:hidden }`; removed after first English apply or after 1500 ms.

### 5.2 Module contracts
- `boot.js`: `initI18n()`, `renderLayout()`, `await import('./pages/' + page + '.js')`, `mod.render(ctx)` with `ctx = { page, root: #app, params }`; `onLangChange(() => { renderLayout(); mod.render(ctx); })`; `popstate` → re-read params → `mod.render(ctx)`.
- Every page module exports `async render(ctx)`, **idempotent** (clear then rebuild). After a language re-render, focus stays on the language toggle; after a filter re-render, focus stays on the control that changed.
- `data.js`: `fetch(url, { cache: 'no-cache' })`, `Promise.all`, memoized. On failure render `.error-state` ("목록을 불러오지 못했습니다 / Couldn't load this list", Retry button, raw data link).
- Loading: `.skeleton` rows put in `#app` before awaiting.
- `dom.h(tag, attrs, ...children)`: strings become text nodes. **`innerHTML` is never used with data.** BibTeX goes in `<pre>` via `textContent`.
- External links: `target="_blank" rel="noopener"`, "↗" glyph, visually hidden "(새 창) / (opens in new tab)".
- Unknown referenced ids are skipped (dev `console.warn` only when `location.hostname` is `localhost`/`127.0.0.1`).

---

## 6. Data JSON schemas

Conventions (all files):
- UTF-8, 2-space indent, wrapper `{ "$schema": "./schema/<name>.schema.json", "schemaVersion": 1, "items": [ … ] }` (site.json and menu.json are objects with `schemaVersion`). Items stored **newest first**.
- `id`: `^[a-z0-9]+(?:-[a-z0-9]+)*$`, ASCII, unique per file, never changed after publishing.
- `L` = `{ "ko": string, "en": string }`; `ko` non-empty required; `en` may be `""` (falls back to ko and the element gets `lang="ko"`, plus a small "(한국어)" marker in EN mode).
- `LP` = `{ "ko": string[], "en": string[] }` (paragraphs, plain text, no `<`).
- Dates `YYYY-MM-DD`; `YYYY-MM` allowed for project periods and tool releases; years are integers.
- `placeholder: true` on every example record.
- No HTML in text fields (validator rejects `<`).
- Placeholder DOIs use the reserved prefix `10.5555/example.<n>`; emails use `@example.org`.

### 6.1 `site.json`
```json
{
  "schemaVersion": 1,
  "placeholderMode": true,
  "baseUrl": "https://example.github.io/datacomm-lab/",
  "updated": "2026-12-13",
  "name": {"ko":"데이터커뮤니케이션연구소","en":"Data Communication Lab"},
  "shortName": "DCL",
  "tagline": L, "mission": L, "intro": LP,
  "values": [{"icon":"<sprite id>","title":L,"text":L}],
  "history": [{"year":2024,"text":L}],
  "director": {"person":"<person-id>","message":LP},
  "affiliation": L, "address": L,
  "email": "lab@example.org", "pressEmail": "", "participantEmail": "", "phone": "", "mapUrl": "",
  "pressTopics": [L],
  "faq": [{"q":L,"a":L}],
  "testimonial": {"person":"<person-id>","text":L},
  "ethics": {"irb":"[예시] IRB 승인번호 0000-000","text":LP},
  "newsletter": {"url":"","visible":false},
  "participation": {"showHeaderCta": true},
  "featured": {"project":"<project-id>"},
  "license": L,
  "social": [{"kind":"github|x|youtube|linkedin|bluesky|rss","url":""}]
}
```

### 6.2 `menu.json`
As `team-reports/operations.md §4` (`header[]` with `id,label:L,href,visible,children[]`; `cta`; `footer[] {id,heading:L,links[]}`; `utility[]` with `external`). Content per §2.2–2.3 of this blueprint.

### 6.3 `areas.json` items
`{ id, name:L, summary:L, description:LP, icon:"<sprite id>", color:1..6, order:int, placeholder }`

### 6.4 `projects.json` items
```
{ id, title:L, summary:L (plain-language, ≤160 chars ko), question:L, method:L, description:LP,
  status:"active"|"planned"|"completed", start:"YYYY-MM", end:"YYYY-MM"|null,
  areas:[area-id], lead:[person-id], members:[person-id],
  funding:L|null, publications:[pub-id], tools:[tool-id], news:[news-id],
  figure:"<figure-id>"|null, links:[{label:L,url}], tags:[tag-id], placeholder }
```
Reverse links (publications/news/tools listing this project) are merged and de-duplicated.

### 6.5 `people.json` items
```
{ id, name:{ko,en}, initials:"A", role:"director"|"faculty"|"postdoc"|"researcher"|"staff"|"phd"|"ms"|"undergrad"|"collaborator",
  title:L, status:"current"|"alumni", order:int (default 100), photo:"" (empty → initials avatar),
  bio:L, interests:[L], areas:[area-id] (first = primary), email:"",
  links:[{kind:"website|scholar|orcid|github|x|linkedin|cv", url}],
  joined:2024, left:int|null, degree:L|null, currentPosition:L|null (alumni), placeholder }
```

### 6.6 `publications.json` items
```
{ id ("{year}-{firstauthor}-{keyword}", e.g. "2026-researcher-a-framing"),
  type:"journal"|"conference"|"preprint"|"report"|"book"|"chapter",
  year:int, date:"YYYY-MM-DD"|null,
  title:L, lang:"ko"|"en",
  authors:[{"person":person-id} | {"name":string}],
  venue:L, volume:"", issue:"", pages:"",
  doi:string|null, url:"", pdf:"", data:"", code:"", preregistration:"",
  openAccess:bool,
  summary:L (REQUIRED, 2–3 sentences, ≤280 chars ko / ≤320 en),
  abstract:L|null,
  areas:[area-id] (max 2), projects:[project-id], tags:[tag-id] (max 5),
  bibtexOverride:string|null, featured:bool, placeholder }
```

### 6.7 `tags.json` items
`{ id, label:L }`

### 6.8 `tools.json` items
```
{ id, kind:"dataset"|"software"|"dashboard"|"codebook"|"instrument", name:L, summary:L, description:LP,
  version:"1.0.0", released:"YYYY-MM-DD"|"YYYY-MM", updated:"YYYY-MM-DD"|null,
  license:"CC BY 4.0", access:"open"|"on-request"|"restricted", doi:string|null,
  links:[{kind:"github|osf|zenodo|pypi|cran|docs|download|website", url}],
  maintainers:[person-id], areas:[area-id], publications:[pub-id], projects:[project-id], tags:[tag-id], placeholder }
```

### 6.9 `news.json` items
```
{ id ("{YYYY-MM-DD}-{slug}"), category:"news"|"event"|"media"|"award", date:"YYYY-MM-DD", pinned:bool,
  title:L, summary:L, body:LP, author:person-id|null,
  event:{ start:"YYYY-MM-DDTHH:mm", end:string|null, location:L, online:bool, registerUrl:"" } | null  (required if category=event),
  externalUrl:"", outlet:L|null (media),
  image:"", imageAlt:L|null, links:[{label:L,url}],
  people:[person-id], projects:[project-id], publications:[pub-id], areas:[area-id], placeholder }
```
At most one `pinned: true`.

### 6.10 `opportunities.json` items
```
{ id, kind:"position"|"study", open:bool, opens:"YYYY-MM-DD"|null, closes:"YYYY-MM-DD"|null,
  title:L, summary:L, details:LP, contactEmail:"", applyUrl:"",
  // position only
  positionType:L|null,            // e.g. "석사과정 / MS student"
  // study only
  audience:L|null, duration:L|null, reward:L|null, irb:string|null, url:"" (external survey),
  placeholder }
```
An item is **open** when `open === true` AND (`opens` is null or ≤ today) AND (`closes` is null or ≥ today), using the visitor's local date.

### 6.11 `figures.json` items
```
{ id, type:"bar"|"line"|"dot"|"stat", unit:"%"|"", title:L (takeaway sentence, starts "[예시]"),
  labels:{ko:[],en:[]}, series:[{name:L, values:[number]}] (≤4), highlight:int|null,
  source:L, placeholder }
```
Generated markup is exactly `team-reports/other.md §2.3` (figure, figcaption title, `svg role="img"` with generated `<desc>`, `<details>` data table, source line).

### 6.12 Validator (`scripts/validate-core.js`)
Rules = union of Ops §9 and Arch §10: JSON parses (line/column), `schemaVersion`, required fields, enums, id pattern + uniqueness, dates, `ko` non-empty, cross-references resolve (areas, people, projects, publications, tools, news, tags, figures, site.featured, site.director), `event` required for events, ≤1 pinned, menu limits (6/4, depth 2), menu `href` files exist, image files exist, no `<` in text, no `<<` template hints left, `strings.js` ko/en key parity (Node only). Warnings: empty `en`, placeholder records present (count printed), past `closes` while `open:true`. `placeholderMode:false` with placeholder records present → **error** (launch gate).

---

## 7. i18n

- **State:** `localStorage['dcl-lang']` = `ko` | `en`. Default `ko`; browser language ignored. `?lang=ko|en` overrides and is stored (in `lang-init.js`).
- **Toggle:** sets storage, `documentElement.lang`, updates `?lang` with `replaceState` only if it was already present, calls `applyStatic()`, updates `document.title` (`{page} | 데이터커뮤니케이션연구소` / `{page} | Data Communication Lab`), dispatches `lang:change`, announces "영어로 전환됨 / Switched to English" (or Korean equivalent) in `#a11y-status`. Same page, same scroll position, no reload.
- **Static text:** `data-i18n="key"` → `textContent`; `data-i18n-attr="aria-label:key;placeholder:key2"`. HTML Korean is the ko source; `strings.js` holds both languages with identical keys (namespaces `nav.*`, `page.<page>.*`, `filter.*`, `pub.type.*`, `role.*`, `roleGroup.*`, `status.*`, `news.category.*`, `tool.kind.*`, `tool.access.*`, `a11y.*`, `state.*`, `badge.*`, `cite.*`).
- **Data text:** `tr(L)` → `L[lang] || L.ko || ''`; on fallback the element gets `lang` of the used language and, in EN mode, a small "(한국어)" marker.
- **Search** indexes both languages, so queries work in either UI language.
- **Dates** per D31. **Numbers** `toLocaleString('ko-KR' | 'en-US')`.
- **Layout tolerance:** English 30–40% longer; no fixed-width buttons; card titles clamp at 3 lines with full title in the accessible name; nav collapses below 1024px in both languages.
- **Bilingual static pages:** D39 pattern for privacy/accessibility; 404 shows both.
- **SEO:** D36 (no hreflang; canonical without `?lang`).

---

## 8. Accessibility, SEO, performance, privacy checklist

### 8.1 Accessibility (WCAG 2.2 AA, release-blocking)
- `html[lang]` correct and updated on toggle; fallback fragments carry their own `lang`.
- One `h1` per page, no skipped levels. Landmarks: header, `nav aria-label="주 메뉴 / Main"`, breadcrumb nav with its own label, main, footer. Distinct labels for every `nav`.
- Skip link is the first focusable element and visible on focus above the sticky header.
- `:focus-visible { outline:3px solid var(--c-focus); outline-offset:2px }` (footer: `--c-focus-on-dark`). No `outline:none` without replacement.
- `scroll-padding-top` (D27) so focused/anchored items are never under the sticky header (2.4.11).
- Contrast per token table; meta text never lighter than `--c-muted`.
- Targets ≥44px for buttons and chips, never below 24×24 (2.5.8).
- Body links underlined.
- All interactive controls are native `button`, `a`, `select`, `input`, `details`. No clickable `div`.
- Tabs, dialog, dropdowns and mobile menu follow WAI-ARIA patterns (keyboard, Esc, focus return).
- Filter changes announce result count in `#a11y-status` without moving focus; copy announces "복사됨 / Copied".
- Charts: `role="img"` + generated `<desc>` + data table + source.
- Decorative SVGs `aria-hidden="true"`; avatars `aria-hidden` (name is adjacent).
- Reflow at 320px with no horizontal scroll; 200% zoom; text-spacing overrides don't clip.
- Reduced motion respected.
- Consistent help: identical footer contact on every page (3.2.6).
- Print stylesheet: hides nav, filters, footer columns; expands `<details>`; prints URLs after DOI links.

### 8.2 SEO and sharing
- Per-page unique `<title>` and Korean meta description (≤150 chars), canonical (absolute, from `site.baseUrl` placeholder), OG + Twitter block (`team-reports/other.md §4.1`), `theme-color #0F2A3D`.
- `og:image` → `assets/img/og/og-default.png` 1200×630 (P2; if not produced, omit the `og:image` tags and list it in LAUNCH.md).
- Static JSON-LD `ResearchOrganization` on every page (`name` ko, `alternateName` en, `url`, `logo`, `parentOrganization` "[예시] ○○대학교", `email`, `sameAs: []`).
- Item-level JSON-LD only when `placeholderMode === false` (D35).
- `sitemap.xml`: all pages except 404 and detail templates, with `<lastmod>`. `robots.txt` per Other §4.3 plus D34 note.
- Placeholder phase: static `noindex` on every page (D11). `admin/check.html` always `noindex`.

### 8.3 Performance budget (per page, first load, uncompressed)
HTML ≤30 KB · CSS ≤40 KB · JS ≤80 KB (incl. `charts.js` where loaded) · data ≤150 KB total · above-the-fold images ≤200 KB · web fonts 0 KB · requests ≤30 · **zero third-party requests**. Targets: Lighthouse mobile Performance ≥90, LCP <2.0 s, CLS <0.05, INP <200 ms. Images (when real ones arrive): WebP/AVIF or JPG, explicit `width`/`height`, `loading="lazy" decoding="async"` below the fold; people 400×400 ≤150 KB, news/projects 1200×675 ≤250 KB.

### 8.4 Privacy and security
- No analytics, cookies, third-party fonts, embeds, maps, social widgets or forms. Contact by `mailto:` only.
- `localStorage` used only for `dcl-lang` (functional; no consent banner needed; stated in `privacy.html`).
- CSP + referrer meta per §5.1 on every page except `404.html` (own relaxed CSP, D4).
- No inline scripts (except JSON-LD data blocks and 404), no inline event handlers, no `style` attributes (D5).
- External links `rel="noopener"`; study links labelled "외부 사이트 / External site".
- No university logos until permission (README note).
- Future analytics = ops decision; must be cookieless/self-hostable and `privacy.html` updated first.

---

## 9. Operations model

Full detail in `team-reports/operations.md §5–11`; binding points and changes:

- **Who:** 연구소장 / Director = approver and CODEOWNER of `data/menu.json`, `data/site.json`, `.github/`. 웹 담당 / Content manager (one researcher, rotated every March) = reviews and merges content PRs, handles issue-form requests, runs the monthly check, maintains ADMIN_GUIDE. All members = own profile, own publications, studies and project updates.
- **How content changes:** edit JSON only (GitHub web editor or locally). No HTML/JS edits for content. Copy from `admin/templates/*.json` (hint values `<<필수: … / required: …>>`; validator fails if `<<` remains).
- **Data ownership table:** site.json (content manager), menu.json (content manager + director), people.json (each member; manager adds/removes), publications.json (lab's first/corresponding author; `summary` ko+en mandatory), projects.json/areas.json/tools.json (project leads; manager approves), news.json (manager; others via issue form), opportunities.json (study PI or manager), figures.json (project lead), tags.json (manager).
- **Workflow:** branch `content/<type>-<id>` → PR with checklist (`.github/pull_request_template.md`) → `validate` check (GitHub Actions, Node 20, no npm install) → CODEOWNER review → merge → Pages deploy in about 1–3 min (cache up to 10 min; Ctrl+F5) → mistakes reverted with GitHub "Revert".
- **Repo settings:** default branch `main`; Pages "Deploy from a branch" `main` `/ (root)`; branch protection (PR, 1 approval, `validate` required, code-owner review). Placeholder ids `<DIRECTOR_GH_ID>`, `<CONTENT_MANAGER_GH_ID>`, `OWNER/REPO` replaced at setup.
- **Issue forms:** news-request, publication-add, profile-update, study-recruit, menu-change.
- **Automatic archiving:** home news = pinned + newest (3); events split upcoming/past by `event.start`; studies and positions close by `closes`; alumni via `status: "alumni"` + `left` + `currentPosition` (remove email unless consent); completed projects collapse.
- **Cadence:** news within 1 week (≥1 per month); publications within 2 weeks of acceptance ("(게재 예정 / forthcoming)") and again at DOI; people review Mar 2 and Sep 1; studies weekly while open; menu quarterly (Mar/Jun/Sep/Dec, director-approved PR); **monthly check** first Monday: `admin/check.html` zero errors, click every menu/footer link, home shows current news, close stale studies, check placeholder count.
- **Local preview:** `preview.bat` (`python -m http.server 8000`) → `http://localhost:8000/`. Subpath test: run from the parent folder and open `http://localhost:8000/datacomm-lab/`.
- **Docs:** `README.md` (developer), `ADMIN_GUIDE.md` (editor, outline Ops §11 + section "쉬운 요약 쓰는 법" with Other §1.1 voice rules), `docs/QA.md` (Other §3.10 test procedure), `docs/LAUNCH.md` (§10.9 below).
- **Placeholder swap:** replace records and remove `placeholder` → remove `[예시]` prefixes → set `placeholderMode:false` → remove `noindex` metas → replace `baseUrl`, canonical, robots/sitemap URLs → run validator (must be 0 placeholders) → Lighthouse/axe → push.

---

## 10. Acceptance checklist (the build is audited against this)

Priority: **P1** = must pass for this build; **P2** = should pass, may be listed as a TODO in `docs/LAUNCH.md` with reason.

### 10.1 Structure and hosting
- [ ] P1 All 13 HTML files in §2.1 exist at the root with correct `data-page` and `data-section`.
- [ ] P1 `.nojekyll`, `robots.txt`, `sitemap.xml`, `preview.bat`, `README.md`, `ADMIN_GUIDE.md` exist.
- [ ] P1 No root-absolute paths (`href="/`, `src="/`, `url(/`, `fetch('/`) anywhere except the 404 base computation.
- [ ] P1 Site works served from its folder **and** from the parent folder at `/datacomm-lab/` (subpath test).
- [ ] P1 No external network requests (no CDN, fonts, analytics, embeds) on any page.
- [ ] P1 No build step required; no `package.json` dependencies.
- [ ] P1 `404.html` is self-contained and its home link resolves correctly under a project subpath.

### 10.2 Data and content
- [ ] P1 All 11 data files in §6 exist with `schemaVersion: 1` and match the schemas.
- [ ] P1 `node scripts/validate.mjs` exits 0 (warnings allowed) and `admin/check.html` shows zero errors.
- [ ] P1 Placeholder data volume: ≥6 people (incl. ≥1 director, ≥2 grad students, ≥2 alumni), 4–6 areas, ≥6 projects across all 3 statuses, ≥12 publications across ≥4 types and ≥3 years, ≥6 tools, ≥9 news across all 4 categories incl. ≥1 future event, ≥1 open position, ≥1 open study, ≥1 closed item, ≥2 figures.
- [ ] P1 Every record has `placeholder: true`; titles/org/venue/outlet names carry `[예시]`/`[Example]`; people named only "교수 A / 연구원 A / 졸업생 A" style; DOIs `10.5555/example.<n>`; emails `@example.org`; no photos.
- [ ] P1 Every publication has `summary.ko` and `summary.en`.
- [ ] P1 Content edits need no HTML/JS changes (menu, labels, text all from JSON or strings).

### 10.3 Design
- [ ] P1 `tokens.css` contains exactly the §3.1 tokens; no colours hard-coded elsewhere except in SVG assets.
- [ ] P1 Original logo mark, favicon, icon sprite and hero SVG exist; nothing resembles reference-site branding (no red/violet primary, no copied wording).
- [ ] P1 Components in §3.4 implemented with all states (hover, focus, pressed, selected, empty, error, loading).
- [ ] P1 Layouts match §4 at 375px, 768px, 1024px and 1440px; no horizontal scroll at 320px.
- [ ] P1 No parallax, carousels, scroll reveals, count-ups or autoplay; reduced-motion rule present.
- [ ] P2 Print stylesheet per §8.1.

### 10.4 Navigation and layout
- [ ] P1 Header, mobile menu, dropdowns, footer and breadcrumb are rendered from `menu.json` + `site.json`; static fallback nav present and identical on every page.
- [ ] P1 6 top-level items, ≤4 children, labels exactly as §2.2 (ko and en).
- [ ] P1 `aria-current="page"` on the active section; breadcrumb correct on all pages incl. detail pages and filtered menu links.
- [ ] P1 Mobile menu: 44×44 toggle with `aria-expanded`/`aria-controls`, Esc closes and returns focus, body scroll locked; dropdowns keyboard operable.
- [ ] P1 Header CTA appears only when an open study exists; hidden otherwise.
- [ ] P1 Example notice bar, example badges and footer disclaimer appear when `placeholderMode` is true and disappear when it is false (test by toggling).
- [ ] P1 If `menu.json` fails to load, the fallback nav remains usable.

### 10.5 Behaviour
- [ ] P1 Publications: search (both languages), type/area/year facets, Has data/Has code, sort, result count, clear filters, removable tokens, year grouping, `?person=` filter; state in the URL; back/forward restores state.
- [ ] P1 Submenu links `?type=`, `?category=`, `?area=`, `?role=` pre-filter their pages.
- [ ] P1 `publications.html#pub-<id>` scrolls to, opens and focuses the item.
- [ ] P1 Citation (APA + BibTeX) generated and copyable; copy announced.
- [ ] P1 Research: area/status filters, completed group collapse, area blocks; project detail shows summary, question, method, figure, outputs (incl. reverse links), team, funding.
- [ ] P1 People: 7 tabs with arrow-key navigation and `?role=`; alumni list; person dialog with focus management and `#person-<id>` deep link.
- [ ] P1 News: upcoming events strip, category/year filters, media items link out; news detail renders; unknown ids show "Item not found" + `noindex`.
- [ ] P1 Join: all five anchors; open positions/studies computed from dates; empty states; participation voluntariness sentence present.
- [ ] P1 Home: all 8 sections in order, stat tiles computed from data, recruitment band switches by open positions.
- [ ] P1 Charts render from `figures.json` with `<desc>`, table and source, and re-render on language change.
- [ ] P1 Data-load failure shows error state with retry; loading shows skeleton.

### 10.6 i18n
- [ ] P1 Toggle switches every UI string, data field, date, title, aria-label and chart without reload, keeps scroll position and focus, persists across pages, and `?lang=en` works on first visit.
- [ ] P1 No Korean-to-English flash on load in EN mode.
- [ ] P1 `strings.js` ko/en key sets identical.
- [ ] P1 Missing `en` falls back to Korean with `lang="ko"` on that element.
- [ ] P1 English layouts do not overflow (nav, buttons, cards) at all breakpoints.

### 10.7 Accessibility, SEO, privacy
- [ ] P1 Every item in §8.1 passes; keyboard-only pass of every page.
- [ ] P1 axe: 0 serious/critical issues on every page; Lighthouse Accessibility ≥95.
- [ ] P1 CSP meta present and no CSP violations in the console on any page; no inline `<script>` code (except JSON-LD and 404), no `style` attributes.
- [ ] P1 Each page has unique title, description, canonical, OG block; static `noindex` present during placeholder phase; `ResearchOrganization` JSON-LD valid; no item-level JSON-LD while placeholder.
- [ ] P1 `privacy.html` and `accessibility.html` complete and bilingual.
- [ ] P2 `og-default.png` produced (or documented as TODO).
- [ ] P2 JSON Schemas in `data/schema/` with `$schema` references.

### 10.8 Performance
- [ ] P1 Budgets in §8.3 met on `index.html` and `publications.html` (measure file sizes and request count).
- [ ] P2 Lighthouse mobile Performance ≥90, LCP <2.0 s, CLS <0.05.

### 10.9 Operations deliverables
- [ ] P1 `scripts/validate-core.js` + `scripts/validate.mjs` + `admin/check.html` (noindex) share one rule set.
- [ ] P1 `.github/workflows/validate.yml`, `CODEOWNERS` (placeholder ids), `pull_request_template.md`, 5 issue forms.
- [ ] P1 `admin/templates/` contains the 11 templates in §5, each valid JSON with `<<…>>` hints.
- [ ] P1 `ADMIN_GUIDE.md` covers Ops §11 outline in Korean, including step-by-step publication add, JSON pitfalls, plain-summary writing rules, troubleshooting.
- [ ] P1 `docs/LAUNCH.md` lists: base URL/canonical/robots/sitemap replacement; remove `noindex`; set `placeholderMode:false`; remove `[예시]`; validator 0 placeholders; OG image/logo/favicon check; licence approval (D40); university logo permission; CODEOWNERS/OWNER ids; Lighthouse ≥90/95/95/95 and axe 0 serious; privacy/accessibility dates.
- [ ] P1 `docs/QA.md` lists the manual test procedure (keyboard, NVDA + Chrome, axe, Lighthouse, 200% zoom, 320px, subpath test, language toggle on every page).
