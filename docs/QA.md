# 수동 테스트 절차 / Manual QA procedure

Run before launch and after any change to HTML, CSS or JS (content-only PRs need only the validator).
Serve locally first: `python -m http.server 8000` (or `preview.bat`).

## 0. Automated
- [ ] `node scripts/validate.mjs` exits 0.
- [ ] `admin/check.html` shows 0 errors.
- [ ] DevTools Console: no errors and no CSP violations on every page.
- [ ] DevTools Network: no request to any other host.

## 1. Subpath test
- [ ] Serve the **parent** folder and open `http://localhost:8000/datacomm-lab/`. Every page, image, data file and link works.
- [ ] Open a missing URL on GitHub Pages (e.g. `/datacomm-lab/nope`): `404.html` shows and its home link goes to the site root, not the host root.

## 2. Keyboard only (every page)
- [ ] First Tab shows "본문 바로가기 / Skip to content"; Enter moves focus to `#main`.
- [ ] Focus ring always visible; order follows the visual order; no traps.
- [ ] Desktop dropdowns: Enter/Space opens, Esc closes and returns focus, Tab moves through children.
- [ ] Mobile menu (≤ 1023 px): toggle has `aria-expanded`; Esc closes and returns focus to the toggle; page does not scroll behind.
- [ ] People: tabs move with ←/→/Home/End; a person card opens the dialog; Esc closes it and focus returns to the card.
- [ ] Publications: chips toggle with Enter/Space; "Cite" disclosure opens; Copy button announces "복사됨 / Copied".
- [ ] Language toggle keeps focus on the toggle and keeps the scroll position.

## 3. Screen reader (NVDA + Chrome on Windows)
- [ ] Landmarks: banner, navigation (main, breadcrumb, footer), main, contentinfo.
- [ ] One `h1` per page; headings in order.
- [ ] Language toggle is announced with its state; after switching, content is read in the new language.
- [ ] Filter changes announce the result count ("N건 / N results").
- [ ] `<details>` (completed projects, abstract, cite) announced as expandable.
- [ ] Charts: the SVG title/description is read; the data table is reachable.
- [ ] External links announce "(새 창 / opens in new tab)".

## 4. Tools
- [ ] axe DevTools: 0 serious/critical issues on every page (ko and en).
- [ ] Lighthouse (mobile): Accessibility ≥ 95 on every page; Performance ≥ 90 on index and publications.

## 5. Zoom and widths
- [ ] 200% browser zoom: no lost content or overlapping text, menu usable.
- [ ] 320 px width: no horizontal scroll (ko and en).
- [ ] Check layouts at 375, 768, 1024 and 1440 px.
- [ ] Windows High Contrast / forced colours: focus and chips still visible.

## 6. Language toggle on every page
For each of: index, about, research, project (`?id=` from the research list), data-tools, people, publications, news, news-item, join, privacy, accessibility:
- [ ] Toggle to EN: title, nav, breadcrumb, h1, body, dates, aria-labels and charts switch with no reload.
- [ ] Reload: EN persists with no Korean flash. Open `?lang=en` in a private window: EN on first paint.
- [ ] Fields with empty `en` show Korean with "(한국어)".
- [ ] English text does not overflow buttons, nav or cards.

## 7. Behaviour spot checks
- [ ] Every submenu link (`?type=`, `?category=`, `?area=`, `?role=`) pre-filters its page; breadcrumb shows the filter leaf.
- [ ] Publications: search both languages, facets, sort, tokens, Clear; Back/Forward restores filters; `?person=researcher-a` filters; `#pub-<id>` scrolls, opens and focuses.
- [ ] Unknown `project.html?id=x` / `news-item.html?id=x` shows "항목을 찾을 수 없습니다" and adds noindex.
- [ ] Rename `data/news.json` temporarily: news page shows the error state with Retry; restore it.
- [ ] Set `placeholderMode` false in a local copy: notice bar, badges and footer disclaimer disappear.
- [ ] Set every study `open:false`: header CTA disappears.

## 8. Print
- [ ] Print preview of publications and a project: no nav/filters, URLs printed after links, details expanded.
