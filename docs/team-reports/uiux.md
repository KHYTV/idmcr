# Team report: Web design (UI/UX)

> Verbatim output of the UI/UX specialist: visual identity, components, page layouts, user journeys, interaction and responsive behaviour.
> Superseded where it conflicts with `docs/BLUEPRINT.md` (see its Decisions log).

---

## EVALUATION

## What to borrow and what to avoid from the reference sites

### Borrow
1. **Publication search with faceted chips (CSMaP).** Researchers and journalists need to narrow a list by type, area and year. I'm borrowing the pattern but cutting it down: 3 facet groups instead of about 45 topic tags. Forty-five tags is too many for a small lab, and the filter itself becomes noise.
2. **Expandable abstract, links and BibTeX per publication (Penn).** This keeps long lists scannable. I'm using native `<details>`, which works without JS and is accessible.
3. **Grouping publications by year (Penn).** People scan research history by date. I'm combining this with filters, which Penn lacks.
4. **People grouped by role with role tabs, plus alumni with current positions (Stanford tabs, Penn/CSMaP alumni).** Prospective students care where alumni went, so this also works as recruitment.
5. **Three entry cards under the hero (CSMaP Research/Team/Impact).** This routes visitors early. I'm extending it to 4 audience-based paths (see journeys).
6. **Data & Tools cards with version, release date, license and repo links (CSMaP).** A data communication lab should show its open outputs as first-class items.
7. **Dated news cards with category label (Penn/CSMaP).** Dates signal that the lab is active.
8. **Recruitment CTA band near the footer (Penn RA CTA, CSMaP jobs, Stanford Opportunities).** This is a main goal of a university lab site.

### Avoid
1. **Research page as stacked paragraphs (Penn) or thin areas with no project cards (Stanford).** Use project cards with status, team, period and linked outputs instead.
2. **Dense abstracts with no plain-language summary (CSMaP).** Add a "쉬운 요약 / Plain-language summary" panel to every publication and project. This fits the lab's own subject (communication) and serves journalists and the public.
3. **No search or filters on long lists (Penn, Stanford).** Every list with more than 12 items gets filters.
4. **"Load More" buttons (Stanford).** They hide content from Ctrl+F, printing and deep links. Render the full list, filter client-side, and show a result count.
5. **Photo-heavy heroes and large image card stacks (Stanford).** The content is placeholder, and stock photos of people would look like fake people, which breaks the fixed rule. Use an original abstract "signal" SVG and CSS pattern thumbnails.
6. **Social feed embeds, donate widgets, newsletter forms that need a backend.** They don't work on a static GitHub Pages site and add third-party scripts. Use plain links or mailto instead.
7. **Mega-menus with many submenus (CSMaP, Stanford).** Too heavy for about 7 sections. Use a flat nav plus in-page anchors.
8. **The look of any reference site.** Do not copy Penn's or Stanford's red, NYU's violet, their logos, wording or hero compositions. The identity below (deep ink + data teal + signal coral, "signal bars" mark, monospace data labels) is original.

---

## SPEC

## 1. Design concept: "Signal & Clarity"

The idea is that data becomes understandable signal. Visual traits:
- A calm, high-contrast ink-on-white base.
- One cool "data" color (teal) and one warm "signal" color (coral), used sparingly.
- Monospace for data-like details: dates, DOIs, versions, counts.
- A small original "signal bars" logo mark: 3 ascending rounded bars.
- No photos are needed anywhere.

## 2. Design tokens (`assets/css/tokens.css`, `:root` custom properties)

### 2.1 Color
All contrast ratios below were computed with the WCAG 2.x formula.

| Token | Hex | Use | Contrast |
|---|---|---|---|
| `--c-ink` | `#0F2A3D` | headings, header logo text, footer background, active chip background | 14.80:1 on white |
| `--c-text` | `#1B2730` | body text | 15.22:1 on white, 14.14:1 on surface |
| `--c-muted` | `#4A5A66` | meta text, captions | 7.13:1 on white, 6.62:1 on surface |
| `--c-primary` | `#0B6E75` | links, primary buttons, active tab underline | 6.00:1 on white, 5.57:1 on surface; white on it 6.00:1 |
| `--c-primary-hover` | `#08565C` | link and button hover | 8.41:1 on white |
| `--c-primary-soft` | `#E6F3F3` | chip hover background, featured panel background | primary on it 5.28:1, ink on it 13.02:1 |
| `--c-accent` | `#C2410C` | "signal" highlights, recruiting badge, the third logo bar | 5.18:1 on white, 4.81:1 on surface; white on it 5.18:1 |
| `--c-accent-soft` | `#FFF1EA` | recruiting band background | accent on it 4.69:1 |
| `--c-surface` | `#F4F7F8` | alternate section background, card hover | n/a |
| `--c-bg` | `#FFFFFF` | page background | n/a |
| `--c-border` | `#D5DDE2` | card and divider borders (decorative only) | n/a |
| `--c-border-strong` | `#6E808C` | input, chip and checkbox borders | 4.09:1 on white, 3.80:1 on surface (meets 3:1 for non-text UI) |
| `--c-focus` | `#1D5FD1` | focus ring on light backgrounds | 5.82:1 on white |
| `--c-focus-on-dark` | `#7FB2FF` | focus ring inside the footer | 6.85:1 on ink |
| `--c-footer-text` | `#C9D6DE` | footer body text | 9.98:1 on ink |
| `--c-footer-muted` | `#9FB3C0` | footer meta text | 6.82:1 on ink |
| `--c-footer-link` | `#5EC4C9` | footer links | 7.20:1 on ink |
| `--c-example` | `#7A4E00` | text of the "예시 / Example" badge | 6.65:1 on its background |
| `--c-example-bg` | `#FFF6D6` | background of the "예시 / Example" badge | n/a |
| `--c-success` | `#1E7A46` | "진행 중 / Active" status | 5.35:1 on white |

**Research-area marker colors (`--area-1` to `--area-6`).** All are at least 5:1 on white. Always pair them with a text label; color is never the only cue.

| Token | Hex | Contrast on white |
|---|---|---|
| `--area-1` | `#0B6E75` | 6.0:1 |
| `--area-2` | `#C2410C` | 5.18:1 |
| `--area-3` | `#4338CA` | 7.9:1 |
| `--area-4` | `#5F6B00` | 5.85:1 |
| `--area-5` | `#9D174D` | 7.88:1 |
| `--area-6` | `#1F6FB2` | 5.28:1 |

**Color rules:**
- Accent coral covers no more than about 5% of any screen.
- Never put the focus ring color on a teal button background (1.03:1). The focus style uses an offset ring, so it always sits on the page background.
- No dark mode in v1. Note it as a possible later addition.

### 2.2 Typography
- `--font-sans`: `system-ui, -apple-system, "Apple SD Gothic Neo", "Malgun Gothic", "맑은 고딕", "Noto Sans KR", "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif`
  - No webfont download.
  - Optional later: self-host Pretendard in `assets/fonts/` and put it first in the stack. That needs a separate decision and its license file.
- `--font-mono`: `ui-monospace, "SFMono-Regular", "D2Coding", Consolas, "Liberation Mono", Menlo, monospace`
  - Used for: dates, DOI, version numbers, counts, BibTeX, the logo wordmark "DCL".

**Fluid scale (mobile → desktop):**

| Token | Value | Element |
|---|---|---|
| `--fs-display` | `clamp(2rem, 1.4rem + 2.6vw, 3.25rem)` | hero |
| `--fs-h1` | `clamp(1.75rem, 1.4rem + 1.6vw, 2.5rem)` | page title |
| `--fs-h2` | `clamp(1.375rem, 1.2rem + 0.8vw, 1.75rem)` | section |
| `--fs-h3` | `1.1875rem` (19px) | card title |
| `--fs-body` | `1rem` (16px); `1.0625rem` (17px) at ≥1024px | body |
| `--fs-small` | `0.875rem` (14px) | meta |
| `--fs-xs` | `0.8125rem` (13px) | badges, all caps EN only |

**Weights:** 400 body, 600 UI and labels, 700 headings. No weights below 400 (Korean glyphs get thin and blurry).

**Line height:**
- Body Korean: `1.75` (`:lang(ko)`).
- Body English: `1.6` (`:lang(en)`).
- Headings: `1.3`.

**Korean rules:**
- `word-break: keep-all; overflow-wrap: anywhere;` on body. This stops Korean words breaking mid-word, and long URLs and DOIs still wrap.
- No letter-spacing on Korean.
- English uppercase labels get `letter-spacing: 0.04em`.

**Reading width:** `--measure: 68ch` for prose blocks and abstracts.

### 2.3 Spacing (4px base)
| Token | Value |
|---|---|
| `--sp-1` | 4px |
| `--sp-2` | 8px |
| `--sp-3` | 12px |
| `--sp-4` | 16px |
| `--sp-5` | 24px |
| `--sp-6` | 32px |
| `--sp-7` | 48px |
| `--sp-8` | 64px |
| `--sp-9` | 96px |

- Section vertical padding: `--sp-7` on mobile, `--sp-9` at ≥1024px.
- Card padding: `--sp-5`.
- Gap between stacked cards: `--sp-5`.

### 2.4 Radius, borders, shadow
- `--radius-sm: 6px` (chips, inputs, buttons)
- `--radius-md: 12px` (cards)
- `--radius-pill: 999px` (status pills, language toggle)
- Borders are 1px `--c-border`.
- Single shadow token, `--shadow-1: 0 1px 2px rgba(15,42,61,.06), 0 4px 12px rgba(15,42,61,.06)`. Used only on card hover and the open mobile menu.

### 2.5 Grid and breakpoints
- Container: `max-width: 1200px; margin-inline: auto; padding-inline: 20px` (≥768px: 32px).
- Grid utility `.grid`: `display:grid; gap: var(--sp-5); grid-template-columns: repeat(var(--cols,1), minmax(0,1fr));`

**Breakpoints (mobile-first, `min-width`):**

| Name | Width | Columns | Use |
|---|---|---|---|
| `sm` | 480px | 2 | people grid |
| `md` | 768px | 2 | cards |
| `lg` | 1024px | 3 cards, 4 people | desktop nav appears here |
| `xl` | 1280px | — | container stays 1200px; whitespace only |

## 3. Components (`assets/css/components.css`, BEM-lite class names)

### 3.1 Skip link and example notice
- **Skip link:** `<a class="skip-link" href="#main">본문 바로가기 / Skip to content</a>`. Visually hidden until focused, then pinned top-left with an ink background and white text.
- **Example notice:** `.example-notice` bar above the header.
  - Style: `--c-example-bg` background, `--c-example` text, 14px.
  - Korean text: "이 사이트의 인물·논문·소식은 모두 예시입니다. 실제 내용으로 교체될 예정입니다."
  - English text: "All people, papers and news on this site are placeholder examples."
  - It is controlled by a single config flag (see Dependencies), so it can be removed in one change.

### 3.2 Header (`.site-header`)
- Sticky (`position: sticky; top:0`), white background, 1px bottom border, height 64px (72px at ≥1024px).
- **Left: logo link** `.brand` to `index.html`.
  - Inline SVG mark, 28×28: 3 rounded bars of heights 10, 16 and 22px. The first two are ink, the third is accent coral.
  - Next to the mark: two-line text. "데이터커뮤니케이션연구소" (600, 15px) over "Data Communication Lab" (mono, 12px, muted).
  - Below 480px only the Korean name shows in the active language (or the English name in EN mode).
- **Center/right: primary nav** `.nav` (≥1024px), a horizontal list.

| Nav label (ko / en) | Page |
|---|---|
| 소개 / About | `about.html` |
| 연구 / Research | `research.html` |
| 구성원 / People | `people.html` |
| 논문 / Publications | `publications.html` |
| 데이터·도구 / Data & Tools | `data-tools.html` |
| 소식 / News | `news.html` |

- **Nav link states:** 15px, 600 weight, ink text, padding 8px 12px.
  - The current page link gets `aria-current="page"` and a 3px teal underline bar at its bottom (positioned with `::after`).
  - Hover: text `--c-primary`.
- **Far right:**
  - Primary button "함께하기 / Join us" → `join.html` (`.btn--primary .btn--sm`).
  - Language toggle `.lang-toggle`: a pill button with the text "EN" in Korean mode and "한국어" in English mode. `aria-label` is "Switch to English" or "한국어로 보기"; `lang` is set on the button text.
- **Mobile (<1024px):**
  - Nav hidden. Show `.nav-toggle`: a 44×44 hamburger button with `aria-expanded` and `aria-controls="site-menu"`, label "메뉴 / Menu".
  - When opened, `#site-menu` is a full-width panel below the header: white, `--shadow-1`, links stacked at 48px row height, Join button full width at the bottom, language toggle beside it.
  - Esc closes the menu, focus returns to the toggle, and body scroll is locked while open.
  - With no JS, the menu is shown expanded below the header, using a `.no-js` fallback class removed by JS.

### 3.3 Buttons (`.btn`)
- Min height 44px, padding 0 20px, `--radius-sm`, 15px, 600 weight. `--sm` variant: 36px height (desktop header only; the touch target is kept with padding).
- **`.btn--primary`:** teal background, white text.
  - Hover: `--c-primary-hover`.
  - Active: `transform: translateY(1px)`.
- **`.btn--secondary`:** white background, ink text, 1px `--c-border-strong` border.
  - Hover: `--c-surface` background.
- **`.btn--ghost`:** teal text, no border, underline on hover. Used for "더 보기 →" / "See all →".
- **`.btn--accent`:** coral background, white text. Used only in the recruitment band.
- **Disabled:** `opacity:.5; cursor:not-allowed`. Disabled buttons are avoided; hide the action instead.
- **Links in prose:** teal, underlined (`text-underline-offset: 3px`, thickness 1px, 2px on hover). External links get a "↗" suffix and `rel="noopener"`.

### 3.4 Focus and interaction states (global)
| State | Spec |
|---|---|
| focus-visible | `outline: 3px solid var(--c-focus); outline-offset: 2px; border-radius: inherit;` (in the footer use `--c-focus-on-dark`) |
| hover (cards) | border becomes `--c-border-strong`, `--shadow-1`, title gets underline; no lift/scale |
| pressed | `translateY(1px)` on buttons only |
| selected chip | ink background, white text, plus a "✓" prefix (selection is not shown by color alone) |
| current tab / nav | 3px teal bar + `aria-selected` / `aria-current` |
| loading (JS lists) | skeleton rows in `--c-surface`; no spinner longer than 300ms |
| empty filter result | `.empty-state` message: "조건에 맞는 결과가 없습니다. 필터를 초기화해 보세요. [필터 초기화]" / "No results match these filters. [Clear filters]" |
| error (data load failure) | `.empty-state` with the text "목록을 불러오지 못했습니다" and a link to the raw data file |

Never remove outlines without providing this replacement.

### 3.5 Cards (`.card`)
**Base:** white background, 1px border, `--radius-md`, padding `--sp-5`, flex column, gap `--sp-3`. The whole card is clickable through a stretched link: `.card__link::after{position:absolute; inset:0}` on the title link. Only one real link per card; secondary links get `position:relative; z-index:1`.

| Variant | Contents |
|---|---|
| `.card--news` | Thumbnail (16:9; CSS pattern placeholder `.thumb` in the area color with a dot/bar motif, decorative `aria-hidden`), category label (xs, uppercase in EN), title (h3, 2-line clamp), date (mono, muted, `<time datetime>`), 2-line excerpt |
| `.card--project` | Area marker (8px square in the area color + area name), status pill (`진행 중/Active` green dot; `완료/Completed` gray dot; `준비 중/Planned` outline), title, 1-sentence plain-language summary, meta row (period YYYY–YYYY in mono, team initials avatars up to 4, "+n"), outputs count ("논문 3 · 데이터 1") |
| `.card--person` | Initials avatar 96px circle (background = area color of their main area at 12% tint, ink initials; e.g. "A" for 연구원 A), name, role, 1-line interest, small links (email icon / website); no photos in v1 |
| `.card--tool` | Type label (데이터셋/Dataset, 소프트웨어/Software, 대시보드/Dashboard), name, 2-line description, meta (version `v1.2.0`, release date, license) in mono, buttons "GitHub ↗", "문서/Docs", "인용/Cite" (opens accordion with citation) |
| `.card--path` | Homepage audience cards: icon (inline SVG line icon 24px, stroke 1.75 ink), audience title, 1 line, arrow link |

Every placeholder item also shows `.badge--example` ("예시 / Example") in its meta row.

### 3.6 Filter chips (`.chip`, inside `.filter-bar`)
- Each facet is a `<fieldset>` with a `<legend>` (visible, small, muted) holding a row of toggle buttons: `<button class="chip" aria-pressed="false">`.
- Chip style: height 36px (44px touch area through padding/margin), padding 0 14px, `--radius-pill`, 1px `--c-border-strong` border, white background, 14px text.
  - Hover: `--c-primary-soft` background.
  - Pressed: ink background, white text, "✓ " prefix.
- Multi-select within a facet means OR; across facets means AND.
- **Above results:**
  - Search input `.search` (full width on mobile, 360px on desktop): leading magnifier icon, placeholder "제목·저자·키워드 검색" / "Search title, author, keyword", 300ms debounce.
  - Result count `<p class="result-count" aria-live="polite">총 24건 중 8건</p>`.
  - "필터 초기화 / Clear all" ghost button, shown only when filters are active.
- **Filter state goes into the URL query** (`?type=journal&area=misinfo&q=...`) so views can be shared and the back button works.
- **Mobile (<768px):** facets collapse into a "필터 / Filters (2)" button that toggles the filter panel inline (no modal). Selected chips also show as removable tokens above the results.

### 3.7 Tabs (`.tabs`, People page)
- WAI-ARIA tabs pattern: `role="tablist"`, buttons with `role="tab"`, `aria-selected`, and arrow-key navigation (Left/Right, Home/End).
- Style: horizontal list, bottom border 1px; selected tab gets a 3px teal bar and ink text, others muted. Horizontal scroll on mobile with fade edges.
- Tabs filter the grid (one panel), and the role is reflected in the URL hash (`#students`).

### 3.8 Accordions (`.disclosure`)
- Native `<details class="disclosure"><summary>…</summary><div class="disclosure__body">…</div></details>`.
- Summary: 14px, 600 weight, teal text, chevron that rotates 90deg (rotation disabled under reduced motion), min height 44px.
- **On publications, one row of summaries:** "쉬운 요약 / Plain summary" · "초록 / Abstract" · "BibTeX". Each opens independently.
- BibTeX body: `<pre>` in mono, `--c-surface` background, with a "복사 / Copy" button. On click the button text changes to "복사됨 / Copied" for 2s, announced through `aria-live`.
- FAQ on the Join page uses the same component, full width.

### 3.9 Badges and pills
- `.badge`: xs text, 600 weight, padding 2px 8px, `--radius-sm`.
- Variants:
  - `--type`: surface background, ink text (학술지 Journal / 학회 Conference / 보고서 Report / 단행본 Book / 프리프린트 Preprint).
  - `--example`: as specified in section 3.1.
  - `--new`: coral text on accent-soft background, shown if the item is ≤30 days old.
- `.status-pill`: dot plus label; see project cards in 3.5.

### 3.10 Section header (`.section-head`)
h2 on the left, optional ghost link "전체 보기 →" on the right. Above the h2 sits a 32×4px bar in teal (decorative). It is the only repeated ornament.

### 3.11 Footer (`.site-footer`)
Ink background, `--c-footer-text` text, padding `--sp-8` 0 `--sp-6`. Four columns at ≥1024px, 2 at md, 1 on mobile.
1. Logo mark (inverted: bars in footer-link teal, the third in `#F28B5B`, which is 6.07:1 on ink), lab name in ko and en, 1-line mission.
2. Sitemap links.
3. Contact (placeholder): address line "OO대학교 OO관 000호 (예시)", email `lab@example.ac.kr`, and a "오시는 길 / Directions" link to `about.html#contact`.
4. "소식 받기 / Stay updated": text plus a mailto link button "메일로 구독 신청" (no form, because the static site has no backend), and GitHub / RSS icon links.

Bottom row: "© 2026 Data Communication Lab · 예시 콘텐츠 / Example content" and a last-updated date in mono.

### 3.12 Icons and illustration
- All icons are inline SVG with `stroke="currentColor"`, 24px, stroke 1.75, round caps, drawn originally. Store them as `<symbol>`s in `assets/img/icons.svg` (sprite; use `<svg><use href>`).
- **Hero illustration** `assets/img/hero-signal.svg`: an original abstract composition. A loose scatter of small ink dots (noise) on the left becomes ordered ascending teal bars on the right, with one coral bar, which echoes the logo. 4:3, decorative (`alt=""`).
- **Thumbnail placeholders:** CSS only (`.thumb[data-area="2"]`). Area tint background plus a repeating-linear-gradient bar pattern, with the area name centered.

## 4. Motion
- Transitions: only `color, background-color, border-color, box-shadow`, 150ms ease-out. Chevron rotation 150ms. Mobile menu has no animation (appears instantly) or a 120ms opacity fade.
- Banned: parallax, auto-advancing carousels, scroll-triggered reveal animations, animated counters, autoplay video.
- `@media (prefers-reduced-motion: reduce){ *,*::before,*::after{transition:none!important; animation:none!important; scroll-behavior:auto!important} }`
- Smooth scroll for in-page anchors only when no reduced-motion preference is set. Use `scroll-margin-top: 88px` on anchored headings to clear the sticky header.

## 5. Page layouts
Every page has the same frame:
- Example notice, header, `<main id="main">`, footer.
- Page intro block `.page-hero`: surface background, padding `--sp-7`; breadcrumb (`홈 / 논문`) in small muted text, h1, 1–2 sentence lede (max 60ch).
- Pages and their main content blocks are rendered from data by JS where the architecture area decides; the layout below is the same either way.

### 5.1 `index.html` (homepage, section order fixed)
1. **Hero.** Two columns at ≥1024px (text 7/12, illustration 5/12); stacked on mobile with the illustration below the text, max 320px tall.
   - Eyebrow in mono: "DATA · COMMUNICATION · SOCIETY".
   - h1 display (example): "데이터를 사회가 이해할 수 있는 이야기로" / "Turning data into understanding".
   - Lede: 1 sentence of mission (example).
   - Buttons: primary "연구 둘러보기 / Explore research", secondary "함께하기 / Join the lab".
2. **"어떤 분이신가요? / Find your path."** 4 `.card--path` in a row (2×2 on md, stacked on mobile):

| Path (ko / en) | Description | Link |
|---|---|---|
| 진학 희망자 / Prospective students | "연구 분야와 지원 방법" | `join.html#students` |
| 연구자 / Researchers | "논문·데이터·협업" | `publications.html` |
| 언론·시민 / Press & public | "쉬운 요약과 전문가 문의" | `news.html` (+ press contact) |
| 협력기관 / Partners & funders | "공동연구와 지원" | `join.html#partners` |

3. **Featured research.** One wide panel on `--c-primary-soft` background.
   - Left: area marker, status pill, title, "쉽게 말하면 / In plain words" paragraph (≤3 sentences), "프로젝트 보기 →".
   - Right: a small original static chart SVG (placeholder) with a caption.
4. **Research areas.** Grid of 4–6 tiles (2 columns on mobile, 3 at lg). Each tile: area color bar on the left edge (4px), icon, area name, 1 line, "프로젝트 n건" (mono). Links to `research.html?area=<slug>`.
5. **최근 소식 / Latest news.** `.section-head` plus 3 `.card--news`, newest first.
6. **최근 논문 / Recent publications.** Compact list of the latest 3: type badge, title link, authors, venue, year. Ghost link "전체 논문 →".
7. **데이터·도구 / Open data & tools.** 2 `.card--tool` plus the line "모든 자료는 공개 라이선스로 제공됩니다 (예시)".
8. **Recruitment band.** `--c-accent-soft` background, full bleed.
   - h2 "함께 연구할 사람을 찾습니다 / We're recruiting".
   - 1 line of open positions (example).
   - `.btn--accent` "모집 안내 보기" → `join.html`.
9. Footer.

### 5.2 `about.html`
Single column, 68ch for prose with a sticky in-page TOC on the left at ≥1024px (3/12 columns). Sections in order:
- 미션 / Mission
- 연구실 소개 / What we do (3 short value points as icon list)
- 연혁 / Timeline (vertical list with mono years)
- 연구책임자 인사말 / Director's note (a quote block: left teal bar, attribution "연구책임자 (예시)")
- 오시는 길·연락처 / Contact (`#contact`): address, email, a static map placeholder box (no map embed)
- 언론 문의 / Media inquiries (`#press`): email, expert topics list, link to press-ready summaries

### 5.3 `research.html`
- Page hero, then the filter bar: chips for area (with color markers) and status (진행 중 / 완료 / 준비 중), plus search.
- Grid of `.card--project` (1 / 2 / 3 columns), sorted Active first, then newest.
- Below the grid: "연구 분야 / Research areas" anchors (`#area-<slug>`), one short block per area with description and linked projects. Long-form text goes here, not on top.

### 5.4 `project.html?id=<id>` (project detail; one template rendered by JS)
- Breadcrumb, area marker, status pill, h1, period.
- Two columns at ≥1024px.
  - Main 8/12:
    - "쉽게 말하면 / In plain words" box
    - 연구 질문 / Questions
    - 방법 / Approach
    - 결과물 / Outputs (lists of linked pubs, tools, news, reusing the compact list styles)
  - Aside 4/12, sticky: 참여 연구진 (person mini-rows with initials avatar), 기간, 지원 / Funding (placeholder "OO재단 (예시)"), 관련 분야 chips.
- If the id is missing, show `.empty-state` with a link back to the list.

### 5.5 `people.html`
- Page hero, then tabs: 전체 / All, 교수진 / Faculty, 연구원 / Researchers, 대학원생 / Graduate students, 학부연구생 / Undergraduate RAs, 협력연구자 / Collaborators, 동문 / Alumni.
- **Grid of `.card--person`:** 2 columns at sm, 3 at md, 4 at lg. In the All view the grid is grouped by role with h2 per group.
- **Alumni:** a table-like list (name, degree/year, current position). It collapses to stacked rows on mobile.
- **Card interaction:** clicking a person card opens a `<dialog class="person-dialog">` with bio, interests, selected pubs and links.
  - Esc closes it, focus is trapped while open and returns to the card on close.
  - The deep link `people.html#person-<id>` opens the dialog on load.
  - Fallback without dialog support: an expanded inline section.

### 5.6 `publications.html`
- **Filter bar:**
  - Search.
  - Facets: 유형 / Type, 연구 분야 / Area, 연도 / Year. Year is a `<select>` with "전체", the years and "이전 / Earlier".
  - Toggle chips "데이터 공개 / Has data" and "코드 공개 / Has code".
  - Result count.
  - Sort select: 최신순 / Newest (default) and 제목순 / Title.
- **List** grouped by year. Each year is an h2 in mono, sticky under the header on desktop (`top:72px`, white background).
- **Each item is an `<article class="pub">`:**
  - Row 1: type badge, `badge--example`, `--new` if applicable.
  - Title: h3, link to DOI or PDF when available.
  - Authors: lab members are bold and linked to the people dialog.
  - Venue in italics plus year.
  - Link row (small buttons): DOI ↗ · PDF · 코드 / Code · 데이터 / Data, shown only if present.
  - Disclosures: 쉬운 요약 / Plain summary · 초록 / Abstract · BibTeX.
  - Area chips (small, link to the filtered view).
- No pagination; show all items. If there are over 200 items, revisit.

### 5.7 `data-tools.html`
- Filter chips by type (데이터셋 / 소프트웨어 / 대시보드), then a grid of `.card--tool` (2 columns at md).
- Each card's "인용 / Cite" disclosure shows the citation text and BibTeX with copy.
- A section "이용 원칙 / Use & license" with short prose.

### 5.8 `news.html` and `news-item.html?id=`
- **List:** category chips (소식 / News, 언론보도 / In the media, 행사 / Events, 수상 / Awards), then a grid of `.card--news` (3 columns at lg), newest first.
  - Events in the future appear in a top strip "다가오는 행사 / Upcoming": date block (mono day and month), title, place.
  - "In the media" items link out with a ↗ and the outlet name ("OO일보 (예시)").
- **Detail:** 68ch column with category, h1, date, author byline (연구원 A), body, related project/pub links, and back link.

### 5.9 `join.html` (참여하기 / Join & collaborate)
- Sticky in-page sub-nav (horizontal anchor chips): 대학원 진학 / Students, 연구원 모집 / Positions, 협력·후원 / Partners.
- **`#students`:**
  - "지원 전에 알아두세요" checklist.
  - 3-step process (numbered: 1 관심 분야 확인 → 2 이메일 문의 (CV·관심 연구) → 3 면담).
  - FAQ accordions.
  - Student testimonial quote block (연구원 B, 예시).
- **`#positions`:** cards for open positions (title, type, deadline in mono with a coral "마감 임박" badge when ≤14 days away, apply-by-email button). Empty state: "현재 모집 중인 자리가 없습니다".
- **`#partners`:** what collaboration looks like (3 icon points), past partner types (text only, no logos), and a contact button using mailto with a subject prefilled as "[협력 문의]".

### 5.10 `404.html`
Simple centered message, search link, and the home button, in both languages.

## 6. Bilingual behavior (visual and UX side)
- The toggle keeps the user on the same page and scroll position. It updates `<html lang>`, and the choice persists in `localStorage` (`dcl-lang`).
- Default is Korean. `?lang=en` overrides so English links can be shared.
- Layouts must tolerate English running about 30–40% longer.
  - Nav switches to the hamburger below 1024px in both languages.
  - Buttons never use fixed widths.
  - Card titles clamp to 3 lines (`-webkit-line-clamp`) with the full title in the link's accessible name.
- Mono dates: `2026.03.14` in Korean, `14 Mar 2026` in English. Always use a `<time datetime="2026-03-14">` element.
- Untranslated placeholder text falls back to Korean, with a small "(한국어)" marker in English mode.

## 7. User journeys (target ≤3 clicks to the goal)
1. **Prospective student:** Home → "진학 희망자" path card → `join.html#students` (process plus FAQ) → People "대학원생" tab and alumni current positions to judge outcomes → project cards to check fit → mailto. Success = knows what to send, to whom, and what the lab works on.
2. **Fellow researcher:** Home → Recent publications or "연구자" path → `publications.html` → filter by area or search → open abstract, copy BibTeX, follow Data/Code → `data-tools.html` → cite. Secondary goal: find a collaborator through the people dialog with an email link.
3. **Journalist / public:** Home → "언론·시민" path → news, or a featured research "쉽게 말하면" panel → plain-language summaries on publications → `about.html#press` for a media contact and expert topics. Success = understands the finding without reading the abstract and knows whom to call.
4. **Partner / funder:** Home → "협력기관" path → `join.html#partners` → research cards showing status, outputs and funding line → about mission and timeline → mailto "[협력 문의]". Success = sees track record (outputs per project) and a clear contact route.

## 8. Accessibility checklist (design-level)
- One h1 per page and a logical heading order. Landmarks: header, nav (`aria-label="주 메뉴"`), main, footer.
- Touch targets at least 44×44px. Focus is always visible (3.4). Color is never the only cue (status pills have labels; selected chips have ✓).
- Respect text zoom up to 200% (rem units, no fixed heights on text containers).
- Decorative SVGs: `aria-hidden="true"`. The meaningful featured chart has `<title>`/`<desc>` and a text caption.
- Print stylesheet (`@media print`): hide header nav, filters and footer columns; expand all `<details>` content; show link URLs after DOI links.

## 9. Suggested CSS files
These depend on the architecture's final structure.
- `assets/css/tokens.css`: variables only
- `assets/css/base.css`: reset, typography, links, focus, layout utilities `.container`, `.grid`, `.stack`, `.visually-hidden`
- `assets/css/components.css`: everything in section 3
- `assets/css/pages.css`: page-specific layout rules prefixed `.page-<name>`
- `assets/css/print.css`
- Load order: tokens → base → components → pages; print with `media="print"`.

---

## DEPENDENCIES

## Assumptions about the other areas
1. **Architecture**
   - Placeholder content lives in data files, for example `data/people.json`, `publications.json`, `projects.json`, `news.json`, `tools.json`, `site.json`, with bilingual fields such as `{ko, en}`.
   - Vanilla JS renders cards and lists into the page shells described here, and also handles filters, tabs, the language toggle, the person dialog and the URL query state.
   - The page file names follow section 5: index, about, research, project, people, publications, data-tools, news, news-item, join, 404. If architecture renames them, nav labels and journeys stay the same.
   - Detail pages use query params (`project.html?id=`), which work on GitHub Pages without a server. All asset paths must be relative so they work under the `/<repo>/` subpath.
   - JS loads with `defer`. A `.no-js` class on `<html>` is swapped to `.js` at load. Without JS, the site still shows the nav, the static page intros and a notice that the lists need JS, or the lists are prerendered if architecture chooses that.
2. **Data fields design needs**
   - Every item: `isExample: true` (drives the 예시 badge).
   - Publications: `plainSummary`, `abstract`, `bibtex`, `type`, `areas[]`, `year`, `authors[]` (with member ids), `links{doi,pdf,code,data}`.
   - Projects: `status`, `period`, `members[]`, `outputs[]`, `funding`.
   - People: `role`, `initials`, `areaPrimary`, `currentPosition` (alumni).
   - Tools: `version`, `releaseDate`, `license`, `repoUrl`, `citation`.
   - News: `category`, `date`, `eventDate`, `location`.
   - Site: `showExampleNotice` flag, lab contact info, a recruiting-open flag that toggles the homepage band text.
3. **Management / operations**
   - Someone owns swapping placeholder data for real data. The `.example-notice` and `badge--example` disappear when `showExampleNotice=false` or `isExample=false`.
   - Updates are made by editing JSON (no CMS).
   - Plain-language summaries are written per publication by lab members.
   - There is no backend: contact, subscription and applications are all mailto. If a form service is adopted later, that is a separate decision (privacy and third-party).
4. **Other areas (content, accessibility, SEO)**
   - Example copy follows the naming rule ("연구원 A", "Researcher A", "OO대학교 (예시)") and uses no real logos or photos.
   - Per-page `<title>` and meta description in both languages, plus OG tags. The OG image can reuse `hero-signal.svg` exported to PNG.
   - No analytics or third-party scripts are assumed. Fonts are system fonts only, unless a separate decision approves self-hosting Pretendard (OFL license file required).
