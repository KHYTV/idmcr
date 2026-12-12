# 총괄 감리 보고서 / Supervisor review

- Date: 2026-12-13
- Scope: the build in `datacomm-lab/`, checked against `docs/BLUEPRINT.md` §10 (acceptance checklist). The review covered UI/UX, architecture, menu and operations, and the remaining areas (accessibility, SEO, privacy, performance).
- Method:
  - Files were read directly.
  - `node scripts/validate.mjs` was run.
  - A Node audit script checked data-page and data-section, root-absolute paths, external URLs, style attributes, inline scripts, CSP, meta and OG blocks, JSON-LD, title, description and canonical uniqueness, the fallback nav and hard-coded colours.
  - A second Node script checked data volume and placeholder rules.
  - Browser checks ran on `http://localhost:8794/` (root serving) at 320, 1024 and desktop widths, in ko and en.
  - The subpath test (`/datacomm-lab/`) was not repeated. It relies on the builder's run, and every path was confirmed relative.
- Status key: **pass** = verified; **fixed** = defect found and corrected in this review; **open** = not met or not verifiable here (reason given).

## Fixes made in this review

| # | File(s) | Defect | Fix |
|---|---|---|---|
| F1 | `assets/js/lib/layout.js`, `assets/css/components.css` | With `placeholderMode:false`, item-level `.badge--example` badges still showed (§10.4 requires them to disappear). | `renderNotice()` toggles `html.examples-off` when `placeholderMode === false`. CSS rule `.examples-off .badge--example { display:none }`. Re-tested: 0 badges, no notice, no footer disclaimer. |
| F2 | `.github/ISSUE_TEMPLATE/*.yml` | Unquoted flow-mapping labels. In `publication-add.yml`, `{ label: 쉬운 요약 (한국어, 2–3문장) / … }` splits at the comma into an extra unknown key. GitHub would reject the form. | Quoted every `attributes: { label: … }` value. |
| F3 | `news-item.html` | Static `<title>` and `og:title` duplicated `news.html` ("소식 \| …"), which breaks §10.7 unique titles. | Changed to "소식 상세 \| 데이터커뮤니케이션연구소". JS still sets the item title at runtime. |
| F4 | `assets/css/print.css` | Hard-coded `#000`/`#fff`, which breaks §10.3 (no colours outside tokens and SVG). | Replaced with `var(--c-ink)` / `var(--c-bg)`. |
| F5 | `404.html` | `<body>` had no `data-page="404"`, which §2.1 and §10.1 require. | Added it. |
| F6 | `assets/js/lib/components.js` | Copy failed ("복사하지 못했습니다") wherever the async Clipboard API is denied: some embedded browsers, permissions policy, non-secure LAN previews. | Added a fallback (hidden textarea + `execCommand('copy')`) that returns focus to the button. Verified: "복사됨" is announced. |
| F7 | `docs/LAUNCH.md` | The budget overrun was not listed under known limitations. | Added the measured figures and options. |

After the fixes, `node scripts/validate.mjs` gives 0 errors, 2 expected warnings and 73 placeholders. `node --check` passes on the edited JS. `site.json`, `opportunities.json` and `menu.json` were temporarily altered for the toggle and fallback tests and then restored byte-for-byte from backups.

## 10.1 Structure and hosting

| Item | Status | Notes |
|---|---|---|
| 13 HTML files with correct `data-page` / `data-section` | **fixed** | All 12 non-404 pages matched §2.1. `404.html` lacked `data-page` (F5). |
| `.nojekyll`, `robots.txt`, `sitemap.xml`, `preview.bat`, `README.md`, `ADMIN_GUIDE.md` | pass | All present. `robots.txt` carries the D34 note. `sitemap.xml` excludes 404 and the detail templates. |
| No root-absolute paths except 404 base | pass | Scanned HTML, CSS and JS. The only hits are the 404 `href="/…"` defaults, which the base script rewrites. |
| Works from its folder and from `/datacomm-lab/` | pass | Root serving was verified here. The subpath run is the builder's. All paths are relative and data URLs use `import.meta.url`. |
| No external network requests | pass | The resource timing list on the home page shows only the same origin. External URLs in the code are only `https://doi.org/` link targets and `example.org` data links (anchors, not requests). |
| No build step, no `package.json` | pass | |
| `404.html` self-contained, subpath-aware home link | pass | Inline CSS and JS with its own CSP. The base is the first path segment on `*.github.io`, otherwise `/` (Arch §6 snippet). |

## 10.2 Data and content

| Item | Status | Notes |
|---|---|---|
| 11 data files, `schemaVersion: 1`, match schemas | pass | Each file has `$schema`, and the referenced schema file exists. |
| Validator exits 0; `admin/check.html` zero errors | pass | 0 errors, 2 warnings (past `closes` with `open:true`, kept on purpose; 73 placeholders). The browser checker was reported identical by the builder. It shares `validate-core.js`. |
| Placeholder volume | pass | 12 people (1 director, 3 current grad students, 2 alumni), 5 areas, 6 projects across all 3 statuses, 13 publications across 6 types and 4 years, 6 tools, 11 news in all 4 categories with 1 future event, 1 open position, 1 open study, 2 closed items, 4 figures. |
| `placeholder:true`, `[예시]`/`[Example]` prefixes, letter names, `10.5555/example.n`, `@example.org`, no photos | pass | Checked by script: every record, every title, venue and outlet, all DOIs and emails. No `photo` values. |
| Every publication has `summary.ko` + `summary.en` | pass | |
| Content edits need no HTML/JS changes | pass | Menu, footer, CTA, notice and home or about text come from JSON. UI labels come from `strings.js`. |

## 10.3 Design

| Item | Status | Notes |
|---|---|---|
| `tokens.css` exactly §3.1; no colours elsewhere | **fixed** | Tokens match exactly (programmatic diff: no missing, extra or changed). Fixed `print.css` (F4). `404.html` is the documented D4 exception. |
| Original logo, favicon, sprite, hero SVG | pass | Teal and coral palette with the 3-bar mark. No red or violet primary. |
| §3.4 components with all states | pass | Spot-checked: chips (`aria-pressed`), tabs, disclosures, badges, skeleton, empty, error with retry, and the not-found state. Hover and pressed are visual-only and were not exhaustively checked. |
| Layouts at 375/768/1024/1440; no h-scroll at 320 | pass | At 320 px in en, document `scrollWidth` = 320 on index, about, research, project, data-tools, people, publications, news, join and privacy. The people tabs and join sub-nav chips scroll inside their own container, by design. 1024 en header fits. |
| No parallax, carousels and similar; reduced-motion rule | pass | `base.css` carries the §3.5 rule. No keyframes or animations. |
| P2 print stylesheet | pass | Hides chrome, shows DOI URLs, and `boot.js` opens `<details>` on `beforeprint`. |

## 10.4 Navigation and layout

| Item | Status | Notes |
|---|---|---|
| Header, mobile menu, dropdowns, footer and breadcrumb from JSON; identical static fallback | pass | The fallback nav is byte-identical on all 12 pages (script check). |
| 6 top-level, ≤4 children, labels exactly §2.2 | pass | Every ko and en label and href matches §2.2. |
| `aria-current`; breadcrumbs incl. detail and filtered links | pass | `?type=journal` gives 홈 › 연구 성과 › 학술지 논문. Project detail gives 홈 › 연구 › {title}. `news.html?category=media` gives 홈 › 소식 › 언론 보도. |
| Mobile menu 44×44, `aria-expanded`/`controls`, Esc + focus return, scroll lock; dropdowns keyboard operable | pass | Toggle is 44×44 with `aria-controls="site-menu"`. While open, body overflow is hidden. Esc closes it and focus returns to the toggle. The desktop sub-toggle has `aria-expanded`, and Esc returns focus to it. |
| CTA only when an open study exists | pass | With all studies closed, the CTA is hidden (desktop and mobile). With an open study, it shows. |
| Notice, badges and disclaimer follow `placeholderMode` | **fixed** | The badges did not follow it before F1. All three now disappear when the mode is false. The validator raises the launch-gate error in that state. |
| `menu.json` failure keeps the fallback nav usable | pass | With `menu.json` removed, the fallback nav stays visible and the page content still renders. |

## 10.5 Behaviour

| Item | Status | Notes |
|---|---|---|
| Publications: search (both languages), facets, toggles, sort, count, clear, tokens, year groups, `?person=`, URL state, back/forward | pass | "trust" (en) and "신뢰" (ko) both match. Chip and select changes push URL state and keep focus on the control. Back and forward restore the state. `?person=prof-a` shows the token "교수 A의 성과". Search uses `replaceState`, which is acceptable. |
| Submenu `?type=`, `?category=`, `?area=`, `?role=` pre-filter | pass | Each was verified. |
| `#pub-<id>` deep link | pass | A hidden item clears the filters, opens Cite, focuses the article and scrolls it below the header. |
| APA + BibTeX copyable, copy announced | **fixed** | Generation passes. Copy failed where the Clipboard API is denied (F6). It now announces "복사됨". |
| Research filters, completed collapse, area blocks; project detail sections incl. reverse links | pass | `?area=methods` shows "완료된 프로젝트 (1)" and `#area-*` blocks. The detail page has the plain-words box, question, method, details, figure, outputs (pubs, tools, news, forward and reverse), team, period and funding. |
| People: 7 tabs, arrow keys, `?role=`; alumni; dialog + `#person-<id>` | pass | Arrow keys move to the next tab and update `?role=`. The deep link opens the dialog with focus inside. Closing clears the hash and returns focus to the card button. |
| News: upcoming strip, filters, media link out, detail, unknown id → not found + noindex | pass | Upcoming 2027-01-22 event shown. Media cards use `target=_blank`. The unknown project id gives the empty state and `noindex`. |
| Join: 5 anchors, computed open items, empty states, voluntariness sentence | pass | With studies closed, the empty state and newsletter prompt appear. |
| Home: 8 sections in order, computed stat tiles, recruitment band | pass | 8 sections. Stats are 3 active projects, 13 publications and 4 open tools, all computed. |
| Charts from `figures.json` with `<desc>`, table, source; re-render on language change | pass | Checked on `project.html?id=feed-audit`: `<desc>` switches ko→en. |
| Data-load error with retry; skeleton | pass | Code path checked (`withData` → `errorState` with retry). The builder exercised it in the browser. |

## 10.6 i18n

| Item | Status | Notes |
|---|---|---|
| Toggle switches all strings without reload, keeps scroll and focus, persists, `?lang=en` | pass | After the toggle on home, no Korean text remains outside `lang="ko"` fallbacks. Scroll stayed at 900, focus stayed on the toggle, the switch was announced, the `dcl-lang` value persisted and the title updated. |
| No KO→EN flash | pass | `lang-init.js` sets `i18n-pending` and hides the chrome until the first apply. |
| `strings.js` key parity | pass | Checked by `validate.mjs`. |
| Missing `en` falls back with `lang="ko"` | pass | `lt()` gives `<p lang="ko">…<span lang="en">(Korean)</span>`. The marker is in the UI language, a reasonable reading of §7. |
| No English overflow | pass | Verified at 320 and 1024. At 1024–1279 the en brand text is visually hidden (documented). |

## 10.7 Accessibility, SEO, privacy

| Item | Status | Notes |
|---|---|---|
| Every §8.1 item; keyboard-only pass | partial → **open** | Passed: one h1 on every page, skip link, `:focus-visible` ring, `scroll-padding-top`, native controls, live region, avatars `aria-hidden`, reduced motion, consistent footer. A full manual keyboard pass, the 200% zoom pass and text-spacing were not done in this review (`docs/QA.md` §2, §5). |
| axe 0 serious/critical; Lighthouse a11y ≥95 | **open** | The tools are not available in this environment. Listed in `LAUNCH.md` §5 and `QA.md` §4. |
| CSP meta, no CSP violations, no inline script except JSON-LD and 404, no `style` attributes | pass | Script audit: CSP and referrer on all 12 pages, no inline code, no `style=` in HTML, no `setAttribute('style')`. The only dynamic style is CSSOM `setProperty` (D5). No CSP errors in the console apart from those caused by the test itself. |
| Unique title, description, canonical, OG; static noindex; JSON-LD valid; no item JSON-LD | **fixed** | Fixed the duplicate news-item title (F3). The `ResearchOrganization` JSON-LD parses on all pages. Item JSON-LD is gated on `placeholderMode` (`publications.js`). |
| `privacy.html`, `accessibility.html` complete and bilingual | pass | D39 static ko and en blocks. |
| P2 `og-default.png` | open (documented) | Listed as a TODO in `LAUNCH.md` §3, and the og:image tags are omitted, which §8.2 allows. |
| P2 JSON Schemas with `$schema` | pass | They are minimal (editor aid only, D26). |

## 10.8 Performance

| Item | Status | Notes |
|---|---|---|
| §8.3 budgets on index and publications | **open** | Measured uncompressed. JS is about 84.8 KB on index (lang-init, boot, i18n, strings 24.3 KB, config, layout, dom, data, url, components, cite, home, charts) and about 85.3 KB on publications, against 80 KB. Screen CSS is 43.0 KB against 40 KB (`print.css` adds 0.9 KB). Index makes 31 requests including the HTML against 30, plus the favicon. Data is about 96 KB, which is OK. HTML is about 4–7 KB, which is OK. There are zero third-party requests. Gzipped: about 30 KB JS and 9 KB CSS. The overrun is small, but it is a P1 miss. Options are listed in `LAUNCH.md`. It needs a decision (split `strings.js`, merge `print.css`, or accept). |
| P2 Lighthouse Perf ≥90, LCP, CLS | open | Not measurable here. |

## 10.9 Operations deliverables

| Item | Status | Notes |
|---|---|---|
| `validate-core.js` + `validate.mjs` + `admin/check.html` (noindex) share one rule set | pass | |
| `validate.yml`, CODEOWNERS (placeholder ids), PR template, 5 issue forms | **fixed** | YAML quoting defect fixed (F2). The workflow uses Node 20 with no npm install and read-only permissions. The YAML is still not machine-parsed (no YAML parser available), but a manual review found no remaining ambiguous scalars. |
| 11 templates, valid JSON with `<<…>>` hints | pass | All parse, and every one contains `<<`. |
| `ADMIN_GUIDE.md` covers Ops §11 (Korean): step-by-step publication add, JSON pitfalls, plain-summary rules, troubleshooting | pass | §5.1, §5.1 "쉬운 요약 쓰는 법", §9 and §14. `docs/ADMIN_GUIDE.md` is a marked copy. Keep the two in sync (root is the source). |
| `docs/LAUNCH.md` lists the required launch items | pass | Covers base URL, canonical, robots and sitemap, noindex removal, `placeholderMode`, `[예시]` removal, 0 placeholders, OG, logo and favicon, D40 licence, university logo, CODEOWNERS and OWNER/REPO, Lighthouse and axe gates, and privacy and accessibility dates. |
| `docs/QA.md` manual procedure | pass | Keyboard, NVDA + Chrome, axe, Lighthouse, 200% zoom, 320 px, subpath and language toggle. |

## Open items (owner / next step)

1. **Performance budget (P1)**: JS about 85/80 KB, CSS 43/40 KB, about 31/30 requests. The director must decide between accepting the deviation and having the developer split `strings.js` or merge `print.css`.
2. **axe + Lighthouse (P1 §10.7, P2 §10.8)**: run per `QA.md` §4 before launch.
3. **Full keyboard-only, NVDA, 200% zoom and text-spacing passes (P1 §10.7)**: run per `QA.md` §2, §3 and §5.
4. **`og-default.png` (P2)**: produce it and add the og:image and twitter:image tags.
5. **Issue-form YAML**: confirm the forms render on GitHub after the first push (Issues → New issue).
