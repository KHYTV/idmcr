# 데이터커뮤니케이션연구소 / Institute for Data Media and Communication Research (IDMCR) website

Static website for a university research lab. Plain HTML, CSS and vanilla JavaScript (ES modules).
**No build step, no framework, no CDN, no npm dependencies.** Hosted on GitHub Pages.

> All people, papers, projects and figures are **placeholder examples** ("연구원 A / Researcher A").
> Editors: read **[ADMIN_GUIDE.md](ADMIN_GUIDE.md)** (Korean, step by step). This README is for developers.
> The build follows [docs/BLUEPRINT.md](docs/BLUEPRINT.md) (single source of truth).

## Local preview

`fetch()` does not work on `file://`, so opening `index.html` by double-click shows an error state. Use a local server:

- **Windows:** double-click `preview.bat` (needs Python 3). It opens <http://localhost:8000/>.
- **Any OS:**
  ```bash
  cd datacomm-lab
  python -m http.server 8000
  # open http://localhost:8000/
  ```
- **Subpath test (required before deploy):** run the server from the **parent** folder and open
  <http://localhost:8000/datacomm-lab/>. Everything must work identically; this mirrors `https://<user>.github.io/<repo>/`.

Validate data before committing:

```bash
node scripts/validate.mjs          # Node 18+; exits 1 on errors
```

or open `admin/check.html` in the local preview (same rules, browser UI).

## Deploy to GitHub Pages

1. Create a repository (e.g. `datacomm-lab`) and push the **contents** of this folder to the root of branch `main`.
2. Settings › Pages › Build and deployment › Source: **Deploy from a branch**, Branch: `main`, Folder: `/ (root)`. Save.
3. The site appears at `https://<user>.github.io/<repo>/` after 1–3 minutes. `.nojekyll` makes Pages serve files as-is.
4. Settings › Branches › add protection for `main`: require a pull request, 1 approval, status check **`validate`**, review from Code Owners.
5. Replace `<DIRECTOR_GH_ID>`, `<CONTENT_MANAGER_GH_ID>` in `.github/CODEOWNERS` and `OWNER/REPO` in `data/menu.json` (utility GitHub link).
6. Before public launch work through **[docs/LAUNCH.md](docs/LAUNCH.md)** (base URL, `noindex`, placeholder removal, licences).

GitHub Pages caches files for up to 10 minutes; use Ctrl+F5 to see changes. There are no cache-busting query strings (no build).

## Structure

```
index.html … 404.html        13 pages (BLUEPRINT §2.1). body[data-page] picks the JS module, body[data-section] the active menu item
assets/css/                  tokens.css (design tokens, binding) · base.css · components.css · pages.css · print.css
assets/img/                  logo-mark.png · favicon.png · apple-touch-icon.png · icons.svg (sprite) · hero-signal.svg · og/ people/ projects/ news/ (empty)
assets/js/lang-init.js       classic script in <head>: resolves ko/en before paint (no flash), sets .js class
assets/js/boot.js            module entry: initI18n → renderLayout → import pages/<data-page>.js → render(ctx)
assets/js/lib/               config · strings (UI text ko/en) · i18n · data · dom · url · list · cite · layout · components · charts
assets/js/pages/             one module per page; privacy/accessibility use static.js
data/*.json                  ALL content (site, menu, areas, projects, people, publications, tags, tools, news, opportunities, figures)
data/schema/                 JSON Schemas (editor aid only; scripts/validate-core.js is the rule set)
admin/check.html             browser data checker (noindex)   admin/templates/  copy-paste record templates
scripts/validate-core.js     shared rules (browser + Node)    scripts/validate.mjs  CI runner
.github/                     CODEOWNERS · PR template · issue forms · workflows/validate.yml
docs/                        BLUEPRINT · LAUNCH · QA · ADMIN_GUIDE (copy) · team-reports/
```

## Home page design v2

The home page is data-driven and uses the existing navy/burgundy identity with a compact responsive masthead, a central research-and-news slideshow, research-area cards, an editorial lead project, publication and news lists, and an optional MIRACLE collaboration section. The slideshow alternates up to three active/featured projects (featured first, then newest start dates) and three pinned/recent news items (pinned first, then newest dates). It advances every six seconds and includes previous/next, pause/resume, thumbnail, keyboard, and reduced-motion support. Update `data/site.json` (`featured.project`, `miracle`, `tagline`, `mission`), `data/areas.json` and existing project/publication/news data to curate the home page. Set project or news `image` to an approved local photo; the existing labeled topic illustrations are used otherwise and do not represent research results.

## Content editor and fonts

Open `admin/index.html` from the site footer. The editor authenticates a repository-scoped, fine-grained GitHub token (Contents and Pull requests read/write), keeps it in memory only, and can create or edit notices, news and projects, upload a WebP image, validate the data and request review or publish directly. See ADMIN_GUIDE.md.

The website self-hosts Pretendard Variable (headings, body and navigation). The font is distributed under SIL Open Font License; its license text accompanies the font file in assets/fonts. The previously included Noto Serif KR font is retained but no longer loaded.

## Module contracts

- Every `pages/*.js` exports `async render(ctx)` with `ctx = { page, root: #app, params }`. It must be **idempotent**
  (clear and rebuild); it runs again on language change and on back/forward when the query string changes.
- `lib/data.js` · `loadData('people', 'areas')` → `{ people, peopleById: Map, areas, areasById }`; `site`/`menu` return objects.
  URLs resolve from `import.meta.url` so the site works under any subpath. Memoized; failures throw `DataError`.
- `lib/components.js` · `withData(root, names, loadData, build)` shows a skeleton, then the page, or an error state with Retry.
- `lib/dom.js` · `h(tag, attrs, ...children)` creates elements; strings become text nodes. **`innerHTML` is never used with data.**
  `lt(tag, attrs, L)` renders a `{ko,en}` field and marks a fallback language with `lang` + "(한국어)".
- `lib/i18n.js` · `t(key)` UI strings, `tr(L)` data fields, `setLang()`, `onLangChange()`; event `lang:change` on `document`.
  Language is stored in `localStorage['dcl-lang']`; `?lang=en` overrides.
- `lib/layout.js` · builds header, dropdowns, mobile menu, footer, breadcrumb, example notice and the conditional
  "연구 참여하기" CTA from `data/menu.json` + `data/site.json` + `data/opportunities.json`. If `menu.json` fails, the static
  fallback nav in the HTML stays. Footer link id `foot-newsletter` is rewritten to the newsletter URL or a mailto (D33).
  `setBreadcrumbLeaf(L)` is used by detail pages.
- `lib/url.js` · filter state lives in the query string (`?type=journal,conference&area=…&year=…&q=…`); the hash is for anchors.
- `lib/charts.js` · `renderFigure(fig)` → `<figure>` with `svg[role=img]`, generated `<desc>`, data table and source.

## Rules worth knowing

- **CSP** (`<meta http-equiv>` on every page): `script-src 'self'; style-src 'self'`. No inline scripts (except JSON-LD
  data blocks and `404.html`), no `style=""` attributes, no inline handlers. Dynamic sizes use `el.style.setProperty()`.
- **Relative paths only** (`href="/…"` breaks on a project subpath). `404.html` is self-contained and computes its base.
- **Colours** come from `assets/css/tokens.css` only (exceptions: SVG asset files and the self-contained `404.html`).
- **Placeholder phase:** every page has `<meta name="robots" content="noindex">`; `site.json.placeholderMode: true` shows
  the notice bar and footer disclaimer; item-level JSON-LD is suppressed. See docs/LAUNCH.md to switch off.
- **Budgets:** per page ≤30 requests, JS ≤80 KB, CSS ≤40 KB, data ≤150 KB, zero third-party requests.
- **No university logos** until permission is granted. No photos in v1 (initials avatars).

## Adding a page

1. Copy an existing HTML file, change `<title>`, description, canonical, `data-page`, `data-section`, `h1`/lede `data-i18n` keys.
2. Add `page.<name>.title` / `.lede` to `assets/js/lib/strings.js` (both languages).
3. Create `assets/js/pages/<name>.js` exporting `render(ctx)`.
4. Link it from `data/menu.json` (≤6 top-level items, ≤4 children) and add it to `sitemap.xml`.
5. Run `node scripts/validate.mjs`.

## Licence

Code: MIT (`LICENSE`). Content: CC BY 4.0 (`LICENSE-content.md`). Both are proposed defaults pending lab approval.
