# 출시 체크리스트 / Launch checklist

The site currently runs in **placeholder mode**: all content is example data and every page is `noindex`.
Work through this list (developer + content manager, director signs off) before announcing the site.
Run `node scripts/validate.mjs` after each data step.

## 1. Content
- [ ] Replace every record with `"placeholder": true` in `data/*.json` and delete that field (ADMIN_GUIDE §8).
- [ ] Remove all `[예시]` / `[Example]` prefixes (titles, org, venue, outlet, funding, affiliation, address).
- [ ] Replace example emails (`@example.org`), DOIs (`10.5555/example.*`) and URLs (`https://example.org/…`).
- [ ] Set `data/site.json` → `"placeholderMode": false`. The validator **errors** if any placeholder record remains; it must report **0 placeholders**.
- [ ] Review every publication's plain summary (ko + en) with its author.
- [ ] Photos only with written consent (v1 ships initials avatars; no photos).

## 2. URLs and indexing
- [ ] Decide the final base URL (`https://<user>.github.io/<repo>/` or a custom domain).
- [ ] Replace `https://example.github.io/datacomm-lab/` in: every HTML `<link rel="canonical">`, `og:url`, JSON-LD `url`; `sitemap.xml`; `robots.txt` Sitemap line; `data/site.json` `baseUrl`.
- [ ] Remove `<meta name="robots" content="noindex">` from the 12 public HTML pages. **Keep it** on `404.html` and `admin/check.html`.
- [ ] Update `<lastmod>` in `sitemap.xml`.
- [ ] Note (D34): on a project site `robots.txt` is not read by crawlers (only the host root counts); the noindex meta was the real protection. With a custom domain, `robots.txt` becomes effective.
- [ ] Replace `OWNER/REPO` in the GitHub utility link of `data/menu.json`.

## 3. Brand and assets
- [ ] Check `assets/img/logo.svg`, `favicon.svg` and the hero art with the director.
- [ ] **TODO (P2, not produced):** `assets/img/og/og-default.png` 1200×630. Then add `og:image`, `og:image:width`, `og:image:height`, `twitter:image` to every page (they are omitted now).
- [ ] **University logo:** do not add until the university grants permission in writing.

## 4. Legal and governance
- [ ] **Licence approval (D40):** `LICENSE` (MIT, code) and `LICENSE-content.md` (CC BY 4.0, content) are proposed defaults marked "연구소 승인 필요 / needs lab approval". Approve or change, then remove the notes.
- [ ] `privacy.html` and `accessibility.html`: fill the contact person, set the effective date / last review date (currently placeholders).
- [ ] Replace `<DIRECTOR_GH_ID>` and `<CONTENT_MANAGER_GH_ID>` in `.github/CODEOWNERS`.
- [ ] Branch protection on `main`: PR required, 1 approval, required check `validate`, Code Owner review.
- [ ] Name the content manager in ADMIN_GUIDE §0 and the footer contact.

## 5. Quality gates
- [ ] `node scripts/validate.mjs` → 0 errors, 0 placeholders. `admin/check.html` → 0 errors.
- [ ] Lighthouse (mobile) on index, publications, people, project: Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95.
- [ ] axe DevTools: 0 serious/critical issues on every page.
- [ ] Full manual pass of [QA.md](QA.md), including the subpath test on the real GitHub Pages URL.
- [ ] Budgets: per page ≤ 30 requests, JS ≤ 80 KB, CSS ≤ 40 KB, data ≤ 150 KB, zero third-party requests.

## Known limitations at handover
- `og-default.png` not produced (og:image tags omitted).
- JSON Schemas in `data/schema/` are minimal editor aids; `scripts/validate-core.js` is the authoritative rule set.
- Lighthouse and axe were not run during the build (no extensions in the build environment); run them in §5.
- `404.html` uses hard-coded colours (copied from `tokens.css`) because it must be self-contained.
- In English at 1024–1279 px the header shows the logo mark only (brand text visually hidden) so the six menu items fit.
- Performance budget (§8.3) slightly exceeded, measured 2026-12-13 by the supervisor review: JS about 85 KB uncompressed on `index.html` and `publications.html` (budget 80 KB; `strings.js` alone is 24 KB), screen CSS 43.0 KB (budget 40 KB), about 31 requests on `index.html` including the HTML (budget 30). Gzipped transfer is about 30 KB JS and 9 KB CSS. Options: split `strings.js` per page group, merge `print.css` into `pages.css` under `@media print`, or accept the deviation (director decision). See `docs/REVIEW.md`.
