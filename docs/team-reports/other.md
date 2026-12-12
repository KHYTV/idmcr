# Team report: Other aspects

> Verbatim output of the "other aspects" specialist: content strategy and voice, data visualization identity, accessibility (WCAG 2.2 AA), SEO and sharing, performance budget, privacy, legal/footer, research ethics and open science.
> Superseded where it conflicts with `docs/BLUEPRINT.md` (see its Decisions log).

---

## EVALUATION

## Reference evaluation (my area only)

### Content strategy and voice
**Borrow**
- CSMaP publication cards (type label, linked authors, venue, expandable abstract, topic tags). This is the richest metadata model of the three and makes lists scannable.
- Penn's year grouping plus collapsible Abstract/Links/BibTeX. A copyable citation is a real need of academic visitors.
- CSMaP's "Data & Tools" cards (release date, repo link, lead developer). They show open-science output as something concrete.
- CSMaP alumni with current positions, and Penn's RA-recruitment CTA. Both serve the prospective-student audience, which is the largest non-peer audience a lab site has.
- Stanford's participation CTA ("join a study"). It maps naturally to a communication lab that runs surveys.

**Avoid**
- Penn and Stanford research pages written as stacked paragraphs. Visitors can't see what is ongoing, who works on it, or what it produced.
- CSMaP's dense abstracts with no lay summary. Non-specialists such as journalists, policymakers and students drop off.
- Stanford's "Load More" for publications. It breaks Ctrl+F, deep linking and keyboard users' sense of position. Render everything and filter client-side instead (a small lab will have fewer than 300 items).
- Donate buttons and newsletter forms. A university lab usually can't take donations directly, and a newsletter needs a third-party service and personal data. Leave both out by default.
- Founder quotes and photo-heavy heroes. They depend on real photography that doesn't exist yet. Placeholder photos of "people" would look fake, which breaks the fixed rule.

**Differentiators (where we beat all three references)**
1. Every publication gets a 2-3 sentence plain-language summary ("쉽게 말하면 / In plain words") shown by default, before the abstract.
2. Every research project is a structured card: status, period, team, research question, method, outputs, and one key figure (inline SVG).
3. Every quantitative claim shown as a chart has a visible data table fallback and a source line. A data-communication lab should model good data communication.

### Data visualization identity
None of the references use charts on their own site. That makes it an open niche that fits this lab's name. Borrow nothing visually. Use a small, consistent, accessible inline-SVG chart vocabulary: bar, dot or line, and "stat tile". No chart libraries, since there are no CDNs or build step.

### Accessibility
The references are typical university sites: icon tiles with no text alternatives, low-contrast grey metadata, and filter UIs that aren't announced. Avoid all of these and target WCAG 2.2 AA explicitly, including the new 2.2 criteria: 2.4.11 Focus Not Obscured (sticky header), 2.5.8 Target Size 24x24, and 3.2.6 Consistent Help (contact link in the same place everywhere).

### SEO and sharing
Stanford and CSMaP have OG images and good titles. Borrow that per-page discipline. Add JSON-LD (ResearchOrganization, ScholarlyArticle). None of the references obviously do this, and it gives Google Scholar-like discoverability. Add Highwire `citation_*` meta on publication detail anchors only if detail pages exist. See dependencies.

### Privacy
The references embed social feeds (Stanford) and newsletter or analytics scripts. Avoid all third-party embeds: they leak visitor data and break the no-CDN rule. Default to zero trackers and zero cookies. That also means no consent banner is needed, which is itself a UX win.

---

## SPEC

# Spec: Content, Data-Viz, Accessibility, SEO, Performance, Privacy, Legal, Open Science

All paths are relative to `D:/alcohol studies/datacomm-lab/`.

---
## 1. Content strategy and voice

### 1.1 Voice rules (both languages)
- Plain and concrete. In Korean use 합니다체 in prose and noun-ending forms (명사형 종결) in labels. In English use sentence case for headings, never Title Case For Everything.
- Write sentences of 40 characters or fewer (KO) or 20 words or fewer (EN) in summaries. Explain jargon inline the first time it appears.
- Spell out numbers with units ("응답자 1,200명", "1,200 respondents").
- Mark placeholder content visibly. Every placeholder text node starts with `[예시]` (KO) or `[Example]` (EN). In addition, `<body data-placeholder="true">` adds a fixed, non-obstructive ribbon: "예시 콘텐츠입니다 / Example content". The ribbon is bottom-left, `position:fixed`, sits above the footer and does not cover focus (WCAG 2.4.11). Removing the attribute removes the ribbon. The CSS selector is `body[data-placeholder="true"]::after`.
- People: use "연구원 A … F" / "Researcher A … F", "교수 A" / "Professor A", and "졸업생 A" / "Alumnus A". Avatars are generated initials-in-circle SVGs. Never use stock photos or AI faces.
- Organizations and venues: "[예시] 학술지 A" / "[Example] Journal A", "[예시] 학회 B". DOIs use the reserved test prefix `10.5555/example.<n>`. Never use real-looking DOIs.

### 1.2 Publication content model (one record)
```
{
  id: "pub-2026-01",               // stable, used as #anchor
  year: 2026,
  type: "journal" | "conference" | "report" | "preprint" | "book-chapter",
  title: { ko, en },
  authors: ["researcher-a", "professor-a"], // ids into people data; lab members get links
  externalAuthors: ["[Example] Coauthor X"],
  venue: { ko, en },
  doi: "10.5555/example.1" | null,
  url: "" | null, pdf: "" | null, data: "" | null, code: "" | null,
  areas: ["misinformation"],        // ids into research areas (max 2)
  tags: ["survey", "health"],       // max 5, controlled vocabulary in data/tags.js
  summary: { ko, en },              // REQUIRED plain-language summary, 2-3 sentences, <=280 chars KO / <=320 chars EN
  abstract: { ko, en },             // optional
  openAccess: true | false,
  preregistration: "" | null        // OSF/AsPredicted URL
}
```
**Rendering order on the card:** type badge, year, then title (h3), then authors, then venue, then the **plain-language summary, always visible** (label "쉽게 말하면" / "In plain words"), then badges (Open Access, Data, Code, Preregistered). Below that sit three disclosure buttons: "초록 / Abstract", "인용 / Cite" (shows APA and BibTeX in a `<pre>` with a "복사 / Copy" button), and "링크 / Links".
- Disclosures use `<details><summary>`, which gives keyboard access and no-JS behavior for free.
- The Copy button uses `navigator.clipboard.writeText`. On success it announces "복사됨 / Copied" through the shared live region (§3.6).
- BibTeX and APA are **generated** from the record by `js/cite.js`, so they are never hand-typed.

### 1.3 Research project card model (the main differentiator)
```
{
  id: "proj-health-misinfo",
  status: "ongoing" | "completed" | "planned",
  period: { start: "2025-03", end: null },
  title: { ko, en },
  question: { ko, en },             // one sentence: "We ask whether …"
  method: { ko, en },               // one line: "Panel survey (n=[example] 1,200) + content analysis"
  team: ["professor-a", "researcher-b"],
  funding: { ko, en } | null,       // "[예시] 연구재단 과제"
  outputs: ["pub-2026-01", "tool-codebook"], // ids of publications / tools
  figure: { type: "bar"|"line"|"dot"|"stat", dataRef: "fig-proj-health-misinfo", caption:{ko,en}, source:{ko,en} } | null,
  areas: ["health-communication"]
}
```
**Card layout:** status chip, period, title, the "연구 질문 / Research question" line, the "방법 / Method" line, the team as avatar initials with names, then the key figure. The figure is optional, shown on the project detail section only (not on the list) to keep the list light. Last is the outputs list ("이 연구의 결과물 / Outputs from this project", linking to publication anchors).

**Status chips.** Use text plus shape, never colour alone:
- ongoing: "진행 중 / Ongoing" with a filled circle ●
- completed: "완료 / Completed" with ✓
- planned: "예정 / Planned" with ○

### 1.4 Required pages and sections owned by this area (copy deck)
- **Home:** a mission one-liner (≤ 60 chars KO), 3 "stat tiles" (projects ongoing, publications, open datasets, all computed from the data at runtime, never hard-coded), the latest 3 news items, and a "참여하기 / Take part" CTA.
- **Open Science section** (on the Research page or its own page; see dependencies). It contains a principles list, data and tools cards, and a preregistration policy.
- **Ethics block** (`#ethics`). It holds IRB statement text with a placeholder number, "[예시] IRB 승인번호 0000-000", how participant data is handled, and a contact for participants.
- **Join us / 참여하기.** Recruiting (students/RAs) and study participation are two separate blocks. Participation says plainly that "참여는 자발적이며 언제든 중단할 수 있습니다 / Participation is voluntary and you can stop at any time."
- **Accessibility statement** (`accessibility.html`) and **Privacy notice** (`privacy.html`). See §6 and §7.
- **404 page** (`404.html`, which GitHub Pages serves automatically). It is bilingual and links to Home and the search or publications list.

### 1.5 News item model
`{ id, date: "2026-11-02", category: "award"|"talk"|"paper"|"media"|"lab", title:{ko,en}, body:{ko,en}, link }`
Dates are displayed through `Intl.DateTimeFormat` ("2026년 11월 2일" / "Nov 2, 2026") and use `<time datetime="2026-11-02">`. News items have no thumbnails unless a real image exists. Use a category glyph SVG instead.

---
## 2. Data visualization identity

### 2.1 Principles
1. One message per chart. The title states the takeaway ("[예시] 응답자의 62%가 …"), not the variable name.
2. Use a direct label on every bar or line end. Use a legend only when there are more than 3 series, and no more than 4 series in total.
3. Always include the source line and a data table fallback.
4. Charts start bars at zero. No 3D, no pie charts, no dual axes.

### 2.2 Files
- `js/charts.js` is a vanilla module of about 6 KB minified-equivalent, unminified is fine. It exports `renderBar(el, spec)`, `renderLine(el, spec)`, `renderDot(el, spec)` and `renderStat(el, spec)`.
- `data/figures.js` defines `window.LAB_DATA.figures = { "fig-…": { type, unit, labels:{ko:[],en:[]}, values:[], highlight: 2 } }`.
- Markup hook: `<figure class="chart" data-figure="fig-proj-health-misinfo"></figure>`.

### 2.3 Generated markup (must be exactly this structure)
```html
<figure class="chart" data-figure="fig-x">
  <figcaption class="chart__title" id="fig-x-title">[예시] Takeaway sentence</figcaption>
  <svg role="img" aria-labelledby="fig-x-title fig-x-desc" viewBox="0 0 640 320" preserveAspectRatio="xMidYMid meet" focusable="false">
    <desc id="fig-x-desc">Bar chart. A: 62%, B: 41%, C: 18%.</desc>
    …
  </svg>
  <details class="chart__table"><summary>표로 보기 / View as table</summary><table>…<caption>…</caption></table></details>
  <p class="chart__source">출처 / Source: [예시] …</p>
</figure>
```
- The `<desc>` is generated automatically from the data, listing every label and value.
- The SVG is responsive through its viewBox. Set `width:100%; height:auto; max-height:360px` in CSS.
- On a language toggle, the chart is re-rendered via the `lang:change` CustomEvent (see dependencies).

### 2.4 Visual tokens (CSS custom properties in `css/tokens.css`; colours must pass contrast checks)
- `--viz-ink: #1F2937` for axes and labels (contrast with white ≈ 14.7:1).
- `--viz-muted: #6B7280` for gridlines and non-highlighted bars. Non-text graphics need ≥ 3:1, and on white this is ≈ 4.8:1.
- `--viz-accent: #0F6E8C` for highlighted data (≈ 5.6:1 on white). It is the single highlight colour.
- `--viz-accent-2: #B4531A` for a second series only (≈ 4.9:1 on white).
- Gridlines: `--viz-grid: #E5E7EB` at 1px. They are decorative and exempt, because the labels carry the values.
- Series must be distinguishable without colour. Use direct labels, and give the line series different markers (circle or square).
- Fonts: chart text uses the site body font at 14px, with `font-variant-numeric: tabular-nums`.
- Dark mode: only if the UI/UX area ships one. In that case redefine the same tokens under `@media (prefers-color-scheme: dark)` and keep ≥ 4.5:1 text and ≥ 3:1 marks.

### 2.5 Motion
Charts don't animate by default. An optional 300ms bar grow is wrapped in `@media (prefers-reduced-motion: no-preference)`.

### 2.6 Stat tile
`<div class="stat"><span class="stat__value">12</span><span class="stat__label">진행 중 연구 / Ongoing projects</span></div>`
The value is computed from the data. No count-up animation.

---
## 3. Accessibility (WCAG 2.2 AA, a release-blocking checklist)

### 3.1 Document
- `<html lang="ko">`. The language toggle updates `document.documentElement.lang` to `ko` or `en`.
- Inline foreign-language fragments get `lang="en"` or `lang="ko"`.
- Exactly one `<h1>` per page, with no skipped heading levels.
- Landmarks: `<header>`, `<nav aria-label="주 메뉴 / Main">`, `<main id="main" tabindex="-1">`, `<footer>`. Multiple navs need distinct `aria-label` values.
- `<title>` pattern: `{Page} | 데이터커뮤니케이션연구소` (KO) and `{Page} | Data Communication Lab` (EN). It is updated on toggle.

### 3.2 Skip link
`<a class="skip-link" href="#main">본문 바로가기 / Skip to content</a>` is the first focusable element. It is visually hidden until `:focus`, then shown at top-left with `z-index` above the sticky header.

### 3.3 Focus
- Global rule: `:focus-visible { outline: 3px solid var(--focus, #0F6E8C); outline-offset: 2px; }`. Never use `outline: none` without a replacement.
- Sticky header: add `scroll-padding-top: calc(var(--header-h) + 16px)` on `html`, so focused or anchored elements aren't hidden (2.4.11).
- Disclosure, filter and toggle controls are native `<button>` or `<details>` elements only. No clickable `<div>`.

### 3.4 Contrast and targets
- Body text ≥ 4.5:1 and large text ≥ 3:1. UI component borders and icons ≥ 3:1.
- Metadata grey must not be lighter than `#5B6470` on white (≈ 6:1). Avoid the references' light-grey bylines.
- Interactive targets are at least 24×24 CSS px (2.5.8). Primary buttons and chips are 44px tall.
- Links in body text are underlined (`text-underline-offset: 0.2em`). They aren't distinguished by colour alone.

### 3.5 Images and icons
- Content images need meaningful `alt`. Decorative ones use `alt=""`.
- Avatar initial SVGs use `aria-hidden="true"`, because the name is adjacent text.
- Icon-only buttons (language toggle, menu) need visible text or `aria-label`. The language toggle shows the visible text "EN" or "한국어". It has `lang` set on itself and `aria-label="Switch to English"` / `aria-label="한국어로 보기"`.

### 3.6 Dynamic updates
- Every page has one shared live region: `<div id="a11y-status" class="visually-hidden" role="status" aria-live="polite"></div>`.
- Filters announce their result count: "논문 14건 / 14 publications".
- The language toggle announces "영어로 전환됨 / Switched to English".
- Copy-citation announces as described in §1.2.
- Filters: use a `<fieldset><legend>` group of `<input type="checkbox">` or `<button aria-pressed>`. Results update without moving focus. Filter state goes into the URL hash (`#type=journal&area=misinformation`) so it can be shared.

### 3.7 Motion and preferences
- `@media (prefers-reduced-motion: reduce) { *, *::before, *::after { animation-duration: .01ms !important; transition-duration: .01ms !important; scroll-behavior: auto !important; } }`
- No autoplay, no carousels, no parallax.

### 3.8 Text and layout
- Base font size is 16px minimum (Korean 17px recommended), with line-height 1.7 for KO and 1.6 for EN.
- Set `word-break: keep-all` for Korean.
- Reflow at 320px width without horizontal scroll (1.4.10). Text spacing overrides (1.4.12) must not clip content, so avoid fixed heights on text containers.

### 3.9 No-JS baseline
Navigation, headings and the footer are static HTML. Data-driven lists render via JS. Inside each list container, a `<noscript>` gives a short message plus a link to `data/` files: "JavaScript를 켜면 목록이 표시됩니다 / Enable JavaScript to view this list".

### 3.10 Testing (manual, documented in `docs/QA.md`)
- Keyboard-only pass of every page.
- NVDA plus Chrome on Windows, checking the toggle, filters, details and charts.
- Chrome Lighthouse accessibility score ≥ 95.
- The axe DevTools browser extension, with 0 serious or critical issues.
- 200% zoom and 320px width checks.

---
## 4. SEO and sharing

### 4.1 Per-page `<head>` block (identical structure on every page)
```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>연구 | 데이터커뮤니케이션연구소</title>
<meta name="description" content="(≤ 150 chars KO, page-specific)">
<link rel="canonical" href="https://<user>.github.io/datacomm-lab/research.html">
<meta property="og:type" content="website">
<meta property="og:site_name" content="데이터커뮤니케이션연구소 Data Communication Lab">
<meta property="og:title" content="…"><meta property="og:description" content="…">
<meta property="og:url" content="(canonical)">
<meta property="og:image" content="https://…/assets/og/og-default.png">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="데이터커뮤니케이션연구소 로고와 이름">
<meta property="og:locale" content="ko_KR"><meta property="og:locale:alternate" content="en_US">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#0F6E8C">
<link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/favicon-32.png" sizes="32x32">
<link rel="apple-touch-icon" href="assets/apple-touch-icon.png">
```
- The base URL is a single constant to replace. The placeholder `https://example.github.io/datacomm-lab/` is listed in `README.md` under "Before launch".
- Crawlers see only the KO meta, because the toggle is client-side on the same URL. That is acceptable. Do NOT add `hreflang` alternates, since there are no separate EN URLs. If the architecture adds `?lang=en` URLs later, add `hreflang="ko"`, `hreflang="en"` and `x-default` then.
- OG images: `assets/og/og-default.png` (1200×630, under 100 KB). It shows the lab wordmark and the bilingual name on a flat brand colour, and is made by hand once as a static PNG. Pages may also have `og-research.png` and similar, but those are optional.

### 4.2 Structured data (JSON-LD, inline `<script type="application/ld+json">`)
- **All pages:** a `ResearchOrganization` with `name` (KO), `alternateName` (EN), `url`, `logo`, `parentOrganization` {`CollegeOrUniversity`, name "[예시] 대학교"}, `email`, and `sameAs: []`, left empty until real profiles exist.
- **Publications page:** the JS appends a `<script type="application/ld+json">` element containing an `ItemList` of `ScholarlyArticle` items. Each item has `headline`, `author` (`Person` names), `datePublished` (year), `isPartOf` (venue), `identifier` (DOI URL), `abstract` (from `summary`), `inLanguage`, and `isAccessibleForFree` (from `openAccess`). Note that Google reads JS-injected JSON-LD. Optionally, a pre-generated static version can be pasted later.
- **People page:** no Person JSON-LD while the content is placeholder. Placeholder people must not be emitted as structured entities.
- **News page:** `ItemList` of `NewsArticle` items only after real content exists. Until then, gate it with a constant `SITE.placeholder === true`, which skips news and people schema.

### 4.3 `robots.txt`
```
User-agent: *
Allow: /
Sitemap: https://example.github.io/datacomm-lab/sitemap.xml
```
**Placeholder phase:** while `data-placeholder="true"`, every page instead carries `<meta name="robots" content="noindex">` so example content doesn't get indexed. Removing it is a launch checklist step.

### 4.4 `sitemap.xml`
- A hand-maintained static file listing every `.html` page except `404.html`, each with a `<lastmod>` in YYYY-MM-DD format.
- No `changefreq` or `priority`, because Google ignores them.

### 4.5 Other
- `humans.txt` is optional.
- Use clean anchor ids: `publications.html#pub-2026-01` and `research.html#proj-health-misinfo`. The JS scrolls to and opens the card when the hash matches.

---
## 5. Performance budget (per page, first load, uncompressed)

| Asset | Budget |
|---|---|
| HTML | ≤ 30 KB |
| CSS total (`css/*.css`) | ≤ 40 KB |
| JS total (`js/*.js`) | ≤ 60 KB |
| Data files (`data/*.js`) | ≤ 150 KB total |
| Images per page (excluding lazy-loaded below the fold) | ≤ 200 KB |
| Web fonts | 0 KB by default |
| Total requests | ≤ 20 |

**Metrics.** Targets are a Lighthouse (mobile) Performance score ≥ 90, LCP < 2.0 s, CLS < 0.05 and INP < 200 ms.

**Fonts.** Use a system stack: `font-family: "Pretendard", "Apple SD Gothic Neo", "Malgun Gothic", "Noto Sans KR", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`.
- Pretendard is listed first but only used if the visitor has it installed. Do not self-host a Korean web font: full Korean fonts are over 1 MB each.
- If the UI/UX area insists on a web font, it must be self-hosted as subset WOFF2 files, ≤ 150 KB total, with `font-display: swap`.

**Images**
- Use WebP or AVIF, with explicit `width` and `height` attributes to prevent CLS.
- Add `loading="lazy"` and `decoding="async"` to everything below the fold.
- Use SVG for logos, icons and avatars.

**Scripts**
- All scripts load with `defer`. There are no inline event handlers, which keeps CSP possible.
- No third-party requests of any kind.

---
## 6. Privacy (default: zero data collection)

**What the site does not use**
- No analytics, cookies, fonts or embeds from third parties: no YouTube iframes, social widgets or Google Maps.
- Video uses a thumbnail link that opens the external site. A map is a static image plus an address and an outbound link.
- No forms that POST anywhere. Contact is `mailto:` only, and the address is lightly obfuscated: it is assembled by JS from `data-user` and `data-domain`, with the plain address in `<noscript>`.

**What it stores**
- `localStorage` is used only for language preference, with the key `dcl-lang`. That is functional storage, not tracking, so no consent banner is needed. The privacy page says this.
- Study participation links go to the university's survey system. The link has the visible label "외부 사이트 / external site", and the privacy page explains that participation data is governed by the IRB-approved consent form, not by this website.

**CSP and referrer.** GitHub Pages can't set headers, so add this via meta:
```html
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; font-src 'self'; frame-src 'none'; base-uri 'self'; form-action 'none'">
```
JSON-LD inline scripts are not executed, so they are allowed under this CSP. Do not use inline `<script>` code or `style=""` attributes. If the UI/UX area needs inline styles, add `'unsafe-inline'` to `style-src` only. Also add `<meta name="referrer" content="strict-origin-when-cross-origin">`. External links use `rel="noopener"`.

**Optional analytics later.** If wanted, use only a cookieless, self-hostable tool and update `privacy.html` first. This is documented as an ops decision, not part of the default build.

**`privacy.html` sections.** Each section is bilingual:
1. What we collect (nothing)
2. Local storage (`dcl-lang`)
3. External links
4. Research participation (IRB)
5. Contact
6. Last updated date

---
## 7. Legal and footer

### Footer content
Order is top to bottom, and the footer is identical on all pages, which satisfies 3.2.6 Consistent Help.
1. Lab name (KO/EN), department and university placeholder: "[예시] ○○대학교 ○○학과".
2. Address placeholder and contact email (`mailto`). This is the consistent "help" item.
3. Links: 참여하기/Join us · 연구 윤리/Research ethics (`about.html#ethics` or `open-science.html#ethics`) · 개인정보 처리 안내/Privacy (`privacy.html`) · 접근성/Accessibility (`accessibility.html`) · GitHub (the repo, optional).
4. Licence line: "콘텐츠 CC BY 4.0, 코드 MIT. 단, 논문 원문은 각 출판사 정책을 따릅니다 / Content CC BY 4.0, code MIT; published papers follow each publisher's policy." Add `LICENSE` (MIT) in the repo root, and `LICENSE-content.md` with the CC BY 4.0 notice.
5. A disclaimer while in the placeholder phase: "이 사이트의 인물·논문·수치는 예시입니다 / People, papers and figures on this site are examples."
6. `© 2026 데이터커뮤니케이션연구소`. The year comes from `new Date().getFullYear()`, with static fallback text.

Do not use university logos until permission is granted. Note this in the README.

### `accessibility.html`
- Target standard (WCAG 2.2 AA).
- Measures taken (the list in §3).
- Known limitations: placeholder data, and charts' table fallbacks are summary-level.
- How to report a problem (email), with a response target of 5 working days.
- Date of last review.

---
## 8. Research ethics and open-science elements

**Page or section.** Use `open-science.html` if architecture allows. Otherwise use the `#open-science` section in `research.html`.

1. **Principles.** Four short items, each a heading plus one sentence:
   - 사전등록 / Preregistration
   - 데이터·코드 공개 / Open data & code (whenever privacy allows)
   - 개방형 출판 / Open access
   - 재현 가능성 / Reproducibility
2. **Data and tools cards.** Model:
   `{ id, kind: "dataset"|"codebook"|"software"|"survey-instrument", name:{ko,en}, description:{ko,en}, release: "2026-05", version: "1.0", license: "CC BY 4.0", access: "open"|"on-request"|"restricted", repo: "", doi: "", lead: ["researcher-c"], relatedPubs: ["pub-…"] }`
   The access chip uses text plus an icon: 공개 / Open, 요청 시 / On request, 제한 / Restricted. Do not show "download counts": they need tracking or an API and go stale. This is a deliberate divergence from CSMaP.
3. **Ethics block (`#ethics`).**
   - All human-subject studies are IRB-reviewed, with a placeholder number.
   - Survey data is de-identified before analysis and sharing.
   - Participants may withdraw.
   - A contact for participant questions, separate from the general contact if the lab wants one (placeholder email).
4. **Badges on publication cards.** Use "오픈 액세스 / Open access", "데이터 / Data", "코드 / Code" and "사전등록 / Preregistered", derived from the record fields. Text badges only, no logos.
5. **Citation guidance for the lab's tools.** Each tool card has a "인용 방법 / How to cite" `<details>`, generated by the same `cite.js`.

---
## 9. Launch checklist (`docs/LAUNCH.md`, owned jointly with the ops area)
- [ ] Replace the base URL constant, canonical links, `robots.txt` and `sitemap.xml` URLs.
- [ ] Remove `data-placeholder="true"`, the `noindex` meta, and the `[예시]` prefixes. Set `SITE.placeholder=false` to enable People and News JSON-LD.
- [ ] Swap in real data in the `data/*.js` files. Every publication must have a `summary.ko` and `summary.en`. The `js/validate.js` dev check logs `console.warn` if one is missing.
- [ ] Check real OG image, logo and favicons.
- [ ] Re-run Lighthouse (Perf ≥ 90, A11y ≥ 95, SEO ≥ 95, Best Practices ≥ 95) and axe (0 serious).
- [ ] Update the dates on the privacy and accessibility pages.

---

## DEPENDENCIES

## Assumptions about other areas

**Architecture**
- Data lives in `data/*.js` files that assign to `window.LAB_DATA` (`publications`, `projects`, `people`, `news`, `tools`, `figures`, `tags`). They are not JSON fetched by `fetch()`, so pages also work when opened via `file://` without a server.
- Each text field is a `{ko, en}` object.
- There is a shared `js/i18n.js` that sets `document.documentElement.lang`, stores the preference in `localStorage` key `dcl-lang`, and dispatches `document.dispatchEvent(new CustomEvent('lang:change', {detail:{lang}}))`. My charts, `cite.js`, titles and the live-region announcements listen for it.
- The site is multi-page: `index.html`, `about.html`, `people.html`, `research.html`, `publications.html`, `news.html`, `join.html` (or equivalent), plus my `privacy.html`, `accessibility.html` and `404.html`. `open-science.html` is optional; otherwise it becomes a section of `research.html`.
- There are no separate EN URLs. If the architecture adopts `?lang=en`, the SEO spec adds hreflang.

**UI/UX**
- Provides a sticky header whose height is exposed as `--header-h`, so I can apply `scroll-padding-top`.
- Uses the colour tokens in `css/tokens.css`. My viz and focus tokens (`--viz-*`, `--focus`) must coexist with the brand palette, and any brand colours used for text must still meet ≥ 4.5:1.
- Keeps the system font stack, or else respects the ≤ 150 KB subset web-font cap.
- Uses no inline styles or inline scripts, so the CSP holds. If it needs them, `'unsafe-inline'` goes on `style-src` only.
- Avoids carousels and autoplay.

**Menu/ops**
- Footer links include Privacy, Accessibility, Ethics and Join us.
- Ops owns `docs/LAUNCH.md` and the update workflow. Editors must fill `summary.ko` and `summary.en` for every publication. This is the content differentiator and should be in the editor guide.
- Ops decides any future analytics, which requires updating `privacy.html` first.
- The GitHub repo is named `datacomm-lab`, giving the base path `/datacomm-lab/`. All internal links must therefore be relative, never root-absolute `/…`.
