# Team report: Menu management and operations

> Verbatim output of the menu-management and operations specialist: information architecture, navigation data, content operations, editing guide, GitHub review and deploy workflow.
> Superseded where it conflicts with `docs/BLUEPRINT.md` (see its Decisions log).

---

## EVALUATION

## What to borrow, what to avoid (menus and operations only)

### Borrow
1. **CSMaP's grouped top nav with a few submenus** (Research > Academic Research / Data & Tools / In Progress; Impact > News / Policy / Events / Media). Grouping by what visitors want to do keeps the top bar short and still reaches deep content. We use it, but with fewer groups (6 top items, at most 4 sub-items each), because a small lab has much less content.
2. **A "Work With Us" / "Opportunities" top-level item** (CSMaP, Stanford). Recruitment and study participation are the most practical reasons people visit a lab site, so they get their own top-level item, "참여 / Get Involved", plus a CTA button in the header.
3. **Stanford's participation CTA** (surveys for specific audiences). A communication lab runs surveys, so "연구 참여" becomes a data-driven list of open studies with an audience, duration, IRB number and closing date. Each study hides itself after it closes.
4. **Penn's and CSMaP's people grouped by role, with an alumni section and current positions.** Moving someone to alumni is a one-field change (`status: "alumni"`). Profiles are never deleted, so the lab keeps its history.
5. **Penn's publications grouped by year with type labels, and CSMaP's type filter.** One publications page holds every type, and submenu links pre-filter it with `?type=`. This needs no extra pages and gives one place to edit.
6. **CSMaP's grouping of News / Events / Media under one item.** One `news.json` with a `category` field, and submenu links that pre-filter by category.
7. **Footer with newsletter, contact and recruitment links** (all three sites). The footer repeats the main links in 3 columns plus contact details, which also acts as a sitemap.

### Avoid
1. **Too many top-level items** (Stanford: About / News / Research / flagship initiatives / Publications / Opportunities / search). Flagship initiatives as top-level items go stale when funding ends. Projects live under Research instead.
2. **Navigation hard-coded in HTML.** In a static site, a menu repeated in N pages means N edits per change. We use one `data/menu.json`, and JS renders the header, mobile menu, footer and breadcrumbs from it.
3. **Long lists with no filters or paging** (Penn, Stanford's "Load More" only). Year grouping plus type and category filters keep old items findable without manual archiving.
4. **News that just piles up.** Old news is archived automatically by date (homepage shows the latest 3; the news page shows the latest 12 plus a year selector). Staff never move files to archive anything.
5. **Thin research pages with no status or owner** (Penn, Stanford). Every project record names a lead, has a status (`active` / `completed`) and links outputs, so someone is clearly responsible for each record.
6. **Hidden operations.** None of the references show how content gets updated. We add an ADMIN_GUIDE, templates, issue forms for people without GitHub accounts, automatic checks, and a single approver, so a non-developer can publish safely.
7. **Copying anything.** Labels, structure and wording below are our own. No reference names, taglines or visual identity are reused.

---

## SPEC

# Menu and Operations Spec for the Data Communication Lab site (데이터커뮤니케이션연구소)

Root: `D:/alcohol studies/datacomm-lab/` (repository root = GitHub Pages root)

## 1. Pages (fixed set)

| File | `body[data-page]` | Purpose |
|---|---|---|
| `index.html` | `home` | Homepage |
| `about.html` | `about` | Overview, mission, director's message, location and contact |
| `research.html` | `research` | Research areas, projects, data and tools |
| `project.html?id=…` | `research` + `data-detail="project"` | Project detail (rendered by JS) |
| `people.html` | `people` | Members by role, plus alumni |
| `publications.html` | `publications` | All outputs; filters `?type=journal\|conference\|report\|book` and `?year=` |
| `news.html` | `news` | News, events, media; filter `?category=news\|event\|media` |
| `news-item.html?id=…` | `news` + `data-detail="news"` | News detail |
| `join.html` | `join` | Positions, study participation, collaboration, newsletter |
| `404.html` | `404` | Not found (links home and to the 6 sections) |

Also in the root: `.nojekyll` (required, so GitHub Pages serves `data/` and `admin/` as-is), `robots.txt`, `sitemap.xml` (hand-maintained; lists only the 7 top-level pages).

Every page must contain:
- `<header id="site-header">` with `<nav id="site-nav" aria-label="주 메뉴">`. Inside it, a `<noscript>` block with plain links to the 6 top-level pages, so the menu still works without JS.
- `<nav id="breadcrumb" aria-label="breadcrumb">` (empty; filled by JS; not on `index.html`).
- `<footer id="site-footer">`.
- `<script src="js/menu.js" defer>`.

## 2. Final IA: navigation labels

Header, in display order (array order in `menu.json` = display order):

| id | ko | en | href | Children (ko / en → href) |
|---|---|---|---|---|
| `about` | 소개 | About | about.html | 연구소 개요 / Overview → about.html#overview · 비전과 미션 / Mission → about.html#mission · 연구소장 인사말 / Director's Message → about.html#director · 오시는 길 / Location & Contact → about.html#contact |
| `research` | 연구 | Research | research.html | 연구 분야 / Research Areas → research.html#areas · 프로젝트 / Projects → research.html#projects · 데이터·도구 / Data & Tools → research.html#tools |
| `people` | 구성원 | People | people.html | 연구진 / Team → people.html#team · 졸업생 / Alumni → people.html#alumni |
| `publications` | 연구 성과 | Publications | publications.html | 학술지 논문 / Journal Articles → publications.html?type=journal · 학술대회 발표 / Conference Papers → publications.html?type=conference · 보고서 / Reports → publications.html?type=report |
| `news` | 소식 | News | news.html | 연구소 소식 / Lab News → news.html?category=news · 행사 / Events → news.html?category=event · 언론 보도 / In the Media → news.html?category=media |
| `join` | 참여 | Get Involved | join.html | 연구원 모집 / Open Positions → join.html#positions · 연구 참여 / Join a Study → join.html#participate · 협력 문의 / Collaborate → join.html#collaborate · 뉴스레터 / Newsletter → join.html#newsletter |

Rules:
- At most **6** top-level items and at most **4** children per item. `scripts/validate-core.js` fails the check above these limits.
- **Header CTA button** (`menu.json → cta`): "연구 참여하기 / Join a Study" → `join.html#participate`. It shows only when `site.json → participation.showHeaderCta` is `true` AND at least one study in `participate.json` is open.
- **Language toggle**: `한국어 | English`, outside the menu data. It sets `localStorage["dcl-lang"]`. A `?lang=en` or `?lang=ko` URL parameter overrides it once and is then stored. URLs are the same in both languages.
- **Active state**: the top-level item whose `id` equals `body[data-page]` gets `aria-current="page"`.
- **Child clicks on the same page** (hash or query links) filter or scroll without a full reload where the page script supports it. A normal navigation is also fine.

Footer (`menu.json → footer`), 3 columns plus a utility row:

- **연구소 / The Lab**: 연구소 개요 / Overview · 구성원 / People · 오시는 길 / Location & Contact
- **연구 / Our Work**: 연구 분야 / Research Areas · 연구 성과 / Publications · 데이터·도구 / Data & Tools · 소식 / News
- **함께하기 / Get Involved**: 연구원 모집 / Open Positions · 연구 참여 / Join a Study · 뉴스레터 구독 / Subscribe · 협력 문의 / Collaborate
- **Utility row** (`menu.json → utility`): 개인정보 처리 안내 / Privacy Notice → about.html#privacy · 웹 접근성 / Accessibility → about.html#accessibility · GitHub (external, `visible:false` by default)
- **Bottom line** (from `site.json`): university affiliation, address, email, `© {currentYear} 데이터커뮤니케이션연구소 · Data Communication Lab`.

## 3. Breadcrumbs

- Built by `js/menu.js` from the `menu.json` header tree. Not shown on `index.html` or `404.html`.
- Section page: `홈 › 연구 성과`. With a filter (`?type=journal`, `?category=event`) or a hash that matches a child href: `홈 › 연구 성과 › 학술지 논문`.
- Detail page: `홈 › 소식 › {item title}`. The page script calls `window.DCL.setBreadcrumbLeaf({ko, en})` after loading the item. Titles are cut at 40 characters plus "…".
- Markup: `<ol>`. Every item except the last is a link; the last has `aria-current="page"`. The separator `›` is added in CSS (`::before`), not in the text.
- English home label: "Home".

## 4. The menu data file: `data/menu.json`

```json
{
  "schemaVersion": 1,
  "header": [
    {
      "id": "publications",
      "label": { "ko": "연구 성과", "en": "Publications" },
      "href": "publications.html",
      "visible": true,
      "children": [
        { "id": "pub-journal", "label": { "ko": "학술지 논문", "en": "Journal Articles" }, "href": "publications.html?type=journal", "visible": true }
      ]
    }
  ],
  "cta": { "id": "cta-participate", "label": { "ko": "연구 참여하기", "en": "Join a Study" }, "href": "join.html#participate", "visible": true },
  "footer": [
    { "id": "foot-lab", "heading": { "ko": "연구소", "en": "The Lab" },
      "links": [ { "id": "foot-overview", "label": { "ko": "연구소 개요", "en": "Overview" }, "href": "about.html#overview", "visible": true } ] }
  ],
  "utility": [
    { "id": "util-github", "label": { "ko": "GitHub", "en": "GitHub" }, "href": "https://github.com/OWNER/REPO", "external": true, "visible": false }
  ]
}
```

Field rules:
- `id`: unique, lowercase kebab-case. A top-level `id` must equal the page's `data-page`.
- `label`: both `ko` and `en` required and non-empty. If `en` is missing at runtime, show `ko`.
- `href`: either a relative path to an existing file in the repo (optionally with `#anchor` or `?query`), or an absolute `https://` URL with `"external": true`. External links open in a new tab with `rel="noopener"` and a visually hidden "(새 창) / (opens in new tab)".
- `visible: false` hides an item without deleting it. Staff use this for seasonal items.
- **Order = array order.** There is no `order` field, so there is only one place that decides order. To reorder, move the whole `{ … }` block, and move the comma with it.
- No nesting deeper than 2 levels. A `children` array is allowed only on `header` items.

How staff use it (also in ADMIN_GUIDE §4):
- Add a submenu item: copy an existing child block, change `id`, `label`, `href`.
- Hide an item: set `"visible": false`.
- Rename: edit `label.ko` and `label.en` only. Never change an `id` that matches a page.
- `menu.json` changes require approval by the content manager **and** the director (CODEOWNERS).

## 5. Other content data files (ops view; field details may be extended by the architecture spec)

All files are in `data/`, UTF-8, 2-space indent. Each wraps its records in `{ "schemaVersion": 1, "items": [ … ] }`, **newest first**.

| File | Owner (who edits) | Key ops fields |
|---|---|---|
| `site.json` | Content manager | `name{ko,en}`, `affiliation{ko,en}`, `address{ko,en}`, `email`, `phone`, `showPlaceholderNotice` (bool), `newsletter{url, provider, visible}`, `recruiting{open, deadline, title{ko,en}, detailHref}`, `participation{showHeaderCta}` |
| `people.json` | Each member edits own profile; content manager adds and removes | `id`, `name{ko,en}`, `role` (`director`\|`researcher`\|`postdoc`\|`phd`\|`ms`\|`ra`\|`collaborator`), `status` (`current`\|`alumni`), `years` ("2024–"), `currentPosition{ko,en}` (alumni), `photo`, `email`, `links{}`, `placeholder` |
| `publications.json` | The lab's first or corresponding author | `id`, `year`, `type` (`journal`\|`conference`\|`report`\|`book`), `title{ko,en}`, `authors[]` (each a person `id` or a plain string), `venue`, `doi`, `url`, `abstract{ko,en}`, `summary{ko,en}` (plain-language, at most 2 sentences), `areas[]`, `placeholder` |
| `news.json` | Content manager (others request via issue form) | `id`, `date`, `category` (`news`\|`event`\|`media`), `title{ko,en}`, `summary{ko,en}`, `body{ko,en}` (paragraphs as an array of strings), `image`, `eventDate`, `eventEndDate`, `location{ko,en}`, `externalUrl`, `pinned`, `placeholder` |
| `research.json` | Project leads; content manager approves | `areas[]` {`id`, `title`, `summary`, `icon`}, `projects[]` {`id`, `title`, `summary`, `status` (`active`\|`completed`), `period`, `lead` (person id), `members[]`, `areas[]`, `outputs[]` (publication ids), `funding{ko,en}`, `placeholder`}, `tools[]` {`id`, `name`, `summary`, `released`, `version`, `links{github, osf, docs}`, `leads[]`} |
| `participate.json` | Study PI (any researcher) | `id`, `title{ko,en}`, `audience{ko,en}`, `duration{ko,en}` ("약 15분"), `reward{ko,en}`, `irb` ("IRB No. 0000-00"), `opens`, `closes`, `url` (external survey link), `visible` |
| `menu.json` | Content manager + director | See §4 |

Conventions (the check script enforces these):
- **IDs**: lowercase kebab-case, ASCII only.
  - person `researcher-a`
  - publication `{year}-{firstauthor-romanized}-{keyword}` (e.g. `2026-example-a-framing`)
  - news `{YYYY-MM-DD}-{slug}`
  - project, area and tool ids are short slugs
- **Dates**: `YYYY-MM-DD` only. Years are numbers (`2026`), not strings.
- **Images**:
  - people `assets/img/people/{id}.jpg`, square 400×400, at most 150 KB
  - news `assets/img/news/{id}.jpg`, 1200×675 (16:9), at most 250 KB
  - projects `assets/img/projects/{id}.jpg`, 1200×675
  - File names are lowercase ASCII, with no spaces or Korean characters. A missing image falls back to `assets/img/placeholder-{type}.svg`.
- **Placeholders**: every example record has `"placeholder": true`. It renders a small "예시 / Example" badge. Names follow the "연구원 A / Researcher A" pattern. `site.json.showPlaceholderNotice: true` shows a thin site-wide notice: "현재 예시 콘텐츠가 포함되어 있습니다 / This site currently contains example content." **Launch gate:** the check script prints the number of placeholder records, and before launch it must be 0 and `showPlaceholderNotice` must be `false`.

## 6. Automatic archiving (no manual moves)

- **News**
  - Homepage: the `pinned: true` item (at most 1; the check fails above that) plus the latest items by `date`, 3 cards in total.
  - `news.html`: latest 12, then "이전 소식 보기 / Older news" with a year selector (`?year=`). Items are never deleted.
- **Events** (`category: "event"`): split into "다가오는 행사 / Upcoming" (`eventDate >= today`) and "지난 행사 / Past" automatically.
- **Alumni**: set `status: "alumni"`, fill `years` ("2022–2025") and `currentPosition`. The record moves to `people.html#alumni` (grouped by role, newest leaving year first). Remove `email` unless the person agrees to keep it.
- **Studies**: hidden when `closes < today` or `visible: false`. The join page then shows "현재 모집 중인 연구가 없습니다 / No studies are recruiting right now" plus a newsletter prompt.
- **Recruitment**: `site.json.recruiting.open && deadline >= today` turns on the homepage banner and the "모집 중 / Open" label at `join.html#positions`. Otherwise the section shows "상시 지원 안내 / General inquiries" text and email.
- **Projects**: `status: "completed"` sorts them under "완료된 프로젝트 / Completed" (collapsed by default).

## 7. Calls to action (CTAs)

| CTA | Where | Data | Hidden when |
|---|---|---|---|
| Recruitment ("연구원 모집 중 / We're hiring") | Homepage strip, `join.html#positions`, footer link | `site.json.recruiting` | Closed or past deadline (footer link stays) |
| Study participation | Header CTA button, homepage card, `join.html#participate` | `participate.json` | No open studies |
| Newsletter | Footer block, `join.html#newsletter` | `site.json.newsletter` | `url` empty or `visible:false` |
| Collaborate | `join.html#collaborate` | Static text + `site.json.email` (mailto) | Never |

The site has no backend and collects no personal data on its own pages. The newsletter and surveys link to external services (any form or newsletter tool the lab chooses), opening in a new tab with an external-link label. The privacy notice at `about.html#privacy` states this.

## 8. Roles and update cadence

| Role | Who | Responsibilities |
|---|---|---|
| Approver | 연구소장 (director) | CODEOWNER for `data/menu.json`, `data/site.json`, `.github/`. Final approval on structure changes. |
| Content manager (웹 담당) | 1 designated researcher, rotated yearly in March | Reviews and merges content PRs; handles issue-form requests; runs the monthly check; keeps ADMIN_GUIDE current |
| Contributors | All members | Edit own profile; add own publications, studies and project updates via PR or issue form |

Cadence:
- **News**: within 1 week of the event. Target: at least 1 item per month.
- **Publications**: within 2 weeks of acceptance (`venue` noted "(게재 예정 / forthcoming)") and again when the DOI is issued.
- **People**: on joining or leaving. Full review each semester on **Mar 2** and **Sep 1** (move graduates to alumni, update roles and photos).
- **Studies**: when a study opens. Check closing dates every week while any study is open.
- **Recruitment**: opened and closed each semester.
- **Menu**: reviewed every quarter (Mar, Jun, Sep, Dec). Change only through a PR approved by the director.
- **Monthly check** (first Monday, content manager):
  - Open `admin/check.html` and confirm zero errors.
  - Click every menu and footer link.
  - Confirm the homepage shows current news.
  - Close stale studies.
  - Check the placeholder count.

## 9. Editing workflow on GitHub (non-developer friendly)

Repository settings:
- Default branch `main`.
- Pages: Settings › Pages › "Deploy from a branch", `main`, `/ (root)`.
- Branch protection on `main`: require a PR, require 1 approval, require the status check `validate`, require review from Code Owners.

Repository files:
- `.github/CODEOWNERS`:
  - `* <CONTENT_MANAGER_GH_ID>`
  - `/data/menu.json /data/site.json /.github/ <DIRECTOR_GH_ID> <CONTENT_MANAGER_GH_ID>`
- `.github/pull_request_template.md`. Checklist:
  - [ ] ko and en both filled
  - [ ] dates in YYYY-MM-DD
  - [ ] image added at the correct path and size
  - [ ] `placeholder` removed for real content
  - [ ] checked with check.html or the green CI tick
  - [ ] no personal data without consent
- `.github/ISSUE_TEMPLATE/` (YAML issue forms, for members who do not want to edit JSON):
  - `news-request.yml`
  - `publication-add.yml`
  - `profile-update.yml`
  - `study-recruit.yml`
  - `menu-change.yml`

  Each form's fields mirror the JSON fields. The content manager turns the issue into a PR and links it with "Closes #n".
- `.github/workflows/validate.yml`: on `pull_request` and `push` to main, runs `node scripts/validate.mjs` on Ubuntu with Node 20. **No npm install and no dependencies.**
- `scripts/validate-core.js`: plain JS (UMD-style, attaches to `globalThis.DCLValidate`) holding all rules. It is shared by:
  - `scripts/validate.mjs` (Node, used in CI; reads files with `fs`)
  - `admin/check.html` (browser; loads the same core and `fetch`es `data/*.json`; shows Korean and English messages with file, record id and field)

Checks:
- JSON parses (on failure, report the line and column)
- `schemaVersion` present
- required fields present, ko and en both present
- ids unique and kebab-case
- dates valid
- enum values valid
- references resolve (author person ids, project lead, outputs, area ids)
- `href` targets and image files exist
- menu limits (6 top items / 4 children)
- at most 1 pinned news item
- warn on placeholder records, and on `closes` dates in the past while `visible:true`

**Step by step: add a publication (GitHub web, no install)**
1. Open the repo on github.com › `admin/templates/publication.json`, then copy all of it.
2. Open `data/publications.json`, then click the pencil icon (Edit).
3. Put the cursor right after `"items": [`, press Enter, paste, and type a comma `,` after the pasted closing `}` (newest first, so the new record goes on top).
4. Fill in the fields. Use straight quotes `"` (not “ ”). Write line breaks inside text as separate array items or remove them. Leave unknown optional fields as `""`, or delete the whole line along with its comma.
5. Click "Commit changes…" › "Create a **new branch**", name it `content/pub-{id}`, then click "Propose changes" › "Create pull request". Fill in the checklist.
6. Wait for the `validate` check. Green: request review. Red: click "Details" and fix the line named in the message (same pencil edit on your branch).
7. The content manager reviews and merges. The site updates in about 1–3 minutes. Hard refresh (Ctrl+F5) to see it.
8. Mistake after merge: open the merged PR › "Revert" › merge the revert PR.

The same pattern applies to a person, news item, study or project. To add an image, use "Add file › Upload files" into the correct `assets/img/...` folder **on the same branch**, named `{id}.jpg`.

Local preview (optional, for developers or curious staff): double-click `preview.bat`, which runs `python -m http.server 8000`, then open `http://localhost:8000`. Opening `index.html` directly from disk will not load data, because `fetch` is blocked on `file://`. The guide says this plainly.

## 10. Templates: `admin/templates/`

`person.json`, `alumni-update.json` (fields to change only), `publication.json`, `news.json`, `event.json`, `media.json`, `study.json`, `project.json`, `tool.json`, `menu-item.json`.

- Each is a single valid JSON object with every field present.
- Values are hint strings in the form `"<<필수: 국문 제목 / required: Korean title>>"`. The check script **fails** if any value still contains `<<`.
- `admin/` is publicly reachable but holds no secrets. `robots.txt` has `Disallow: /admin/`.

## 11. `ADMIN_GUIDE.md` outline (repo root, written in Korean with English headings in parentheses)

0. 한눈에 보기 (Quick start): the 3-minute flow; who to ask; the contact for the content manager role
1. 사이트 구조 (Site map): the page table and nav tree from §2; which data file feeds which page
2. 역할과 승인 (Roles & approvals): table from §8; CODEOWNERS explained
3. 업데이트 주기 (Cadence & monthly checklist)
4. 메뉴 관리 (Managing menus): add, hide, reorder, rename items in `menu.json`; limits; what never to change (`id`s of pages)
5. 콘텐츠 추가하기 (Adding content), one subsection each, with the step-by-step from §9:
   5.1 논문·성과 · 5.2 구성원 · 5.3 소식·행사·언론 · 5.4 연구 참여 모집 · 5.5 프로젝트·데이터·도구 · 5.6 모집 공고 · 5.7 뉴스레터 링크
6. 졸업생·지난 소식 정리 (Archiving): alumni change, automatic news and event archiving, closing studies
7. 이미지 규칙 (Images): sizes, file names, compression tip (any free image compressor), consent for photos
8. 예시 콘텐츠 교체 (Replacing placeholders): find `"placeholder": true`, replace, then the launch checklist
9. JSON 문법 주의사항 (JSON pitfalls): commas, straight quotes, braces, no comments, no trailing commas, how to read check error messages
10. 이슈 양식으로 요청하기 (Requests without editing): links to each issue form
11. 검토와 배포 (Review & deploy): PR flow, checks, merge, deploy time, revert
12. 미리보기 (Local preview): `preview.bat` and `admin/check.html`
13. 개인정보·접근성 (Privacy & accessibility): consent for names, photos and emails; alt text required for every image; external survey links
14. 문제 해결 (Troubleshooting): page blank (JSON error, check `admin/check.html`), change not showing (cache or deploy still running), image missing (path or case)
15. 변경 이력 (Guide changelog)

Also: `README.md` (developer-facing: structure, how `menu.js` works, schema versions) links to ADMIN_GUIDE.md.

## 12. `js/menu.js` behavior contract
- On `DOMContentLoaded`:
  1. Resolve the language.
  2. `fetch('data/menu.json')` and `fetch('data/site.json')`, using relative paths so a GitHub Pages project subpath works.
  3. Render the header nav, mobile menu, CTA, footer columns, utility row, contact line and breadcrumb.
  4. Mark the active item.
- Expose `window.DCL = { lang, t(obj), onLangChange(fn), setBreadcrumbLeaf(label), site, menu }` so page scripts reuse the loaded data and language state.
- On fetch or parse failure: keep the `<noscript>`-equivalent static fallback visible (render the 6 hard-coded top links) and `console.error` the file name. The page must never be left without navigation.
- When the language changes: re-render the nav, footer and breadcrumb in place, update `<html lang>`, and call the `onLangChange` subscribers.

---

## DEPENDENCIES

- **Architecture**:
  - Multi-page static HTML (not a single-page app) with the fixed page files in §1.
  - Each page declares `body[data-page]` and, on detail pages, `data-detail`.
  - Content lives in `data/*.json` loaded with relative `fetch()`, so a local HTTP server is needed for preview; `file://` will not load data.
  - A `.nojekyll` file sits at the repo root.
  - Shared `js/menu.js` exposes `window.DCL` (lang, `t()`, `onLangChange`, `setBreadcrumbLeaf`, site, menu), which page scripts use.
  - Bilingual fields are `{ko, en}` objects everywhere.
  - Records are wrapped in `{schemaVersion, items}` and stored newest first.
  - Architecture may add fields, but must keep the ops fields listed in §5 (`id`, `placeholder`, `status`, `visible`, `date`/`closes`/`deadline`, `pinned`, `category`, `type`) and the ID, date and image conventions.
  - CI uses Node 20 built-ins only, with no package.json dependencies. The site itself has no build step.
- **i18n**:
  - Language is stored in `localStorage["dcl-lang"]`, with a `?lang=` override.
  - URLs are the same in both languages.
  - If English is missing, show Korean.
- **UI/UX**:
  - Must render a 6-item header with dropdowns (desktop) or an accordion (mobile), at most 4 children, an optional header CTA button, the language toggle, a breadcrumb `<ol>` with a CSS separator, a 3-column footer plus utility row, the "예시 / Example" badge, and the site-wide placeholder notice.
  - Pages must provide anchors with these exact ids: `#overview #mission #director #contact #privacy #accessibility` (about), `#areas #projects #tools` (research), `#team #alumni` (people), `#positions #participate #collaborate #newsletter` (join).
  - Filter UIs must read and write `?type=`, `?category=`, `?year=`.
- **Hosting and organization**:
  - Public GitHub repo under the lab's account. The director and content manager have GitHub accounts; their IDs replace the placeholders in CODEOWNERS.
  - Newsletter and survey tools are external services chosen by the lab. The site only links to them; there is no backend.
  - Placeholder IDs such as `<DIRECTOR_GH_ID>` and `OWNER/REPO` must be replaced at setup.
