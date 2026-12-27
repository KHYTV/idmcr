# 웹사이트 관리 안내서 (Admin guide)

데이터커뮤니케이션연구소 웹사이트를 **개발 지식 없이** 관리하는 방법입니다.
사이트의 모든 내용은 `data` 폴더의 JSON 파일에 있습니다. **HTML이나 JS 파일은 고치지 않습니다.**

> 지금 사이트의 인물, 논문, 수치는 모두 **예시**입니다. 실제 내용으로 바꾸는 방법은 [8장](#8-예시-콘텐츠-교체-replacing-placeholders)을 보세요.

---

## 웹 관리자 페이지

사이트 상단 오른쪽 또는 하단의 **관리자 로그인** 또는 `admin/index.html`을 엽니다. 저장소 쓰기 권한이 있는 GitHub 계정에서 **Fine-grained personal access token**을 생성합니다. Resource owner는 KHYTV, 저장소는 idmcr만 선택하며 Contents 및 Pull requests 권한은 Read and write로 설정합니다. 토큰은 브라우저 메모리에만 저장되고 새로고침/로그아웃 시 삭제됩니다. 다른 사람에게 공유하거나 저장소·문서에 저장하지 마세요.

- **공지사항 작성**, **연구소 소식 작성**, **연구 프로젝트 작성**을 선택하여 기존 글을 수정하거나 새 글을 작성합니다. 한국어/영어를 별도로 입력할 수 있습니다.
- 사진을 선택하면 최대 2400px WebP로 변환해 업로드합니다. 대체 설명을 작성해 주세요. 저장된 사진은 메인 슬라이드쇼와 본문에 표시됩니다.
- **검토 요청으로 저장** 는 데이터 검증 후 별도의 브랜치 및 PR을 생성합니다. GitHub에서 검토·병합하면 게시됩니다.
- **실제 사이트에 바로 게시**(기본 선택)는 확인 후 기본 브랜치에 커밋합니다. 이미지와 내용은 한 커밋으로 저장하며, 다른 변경이 먼저 게시되면 저장을 중단합니다.
- 게시물 ID는 새 글 생성 시 자동 지정되며 기존 글의 ID는 변경할 수 없습니다. 기존 데이터의 수정하지 않은 필드는 그대로 유지됩니다. 글 삭제 및 논문·구성원 등 다른 데이터는 기존 GitHub 편집 방식을 사용합니다.
- 정적 GitHub Pages이므로 자체 계정/비밀번호 DB 또는 서버 세션을 사용하지 않습니다. 실제 권한은 GitHub API가 검사하며, 페이지 자체는 공개되어 있습니다.

## 0. 한눈에 보기 (Quick start)

내용을 바꾸는 3분 흐름입니다.

1. github.com에서 저장소를 엽니다.
2. `data` 폴더에서 바꿀 파일(예: `publications.json`)을 누르고 연필 아이콘(Edit)을 누릅니다.
3. `admin/templates`에 있는 틀을 복사해 붙여 넣고 내용을 채웁니다.
4. **Commit changes…** → **Create a new branch** → **Propose changes** → **Create pull request**.
5. 초록색 체크(`validate`)가 뜨면 웹 담당자가 검토 후 합칩니다(merge). 1–3분 뒤 사이트에 반영됩니다.

누구에게 묻나요?
- 웹 담당자(Content manager): 매년 3월에 정하는 연구원 1명. 내용 검토와 병합, 월간 점검 담당. 연락처: `lab@example.org` (예시)
- 연구소장(Director): 메뉴(`menu.json`)와 기본 정보(`site.json`) 변경 승인.

---

## 1. 사이트 구조 (Site map)

| 페이지 | 주소 | 내용을 가져오는 파일 |
|---|---|---|
| 홈 | `index.html` | site, projects, publications, news, tools, opportunities, figures, areas |
| 소개 | `about.html` | site (소개 글, 미션, 연혁, 인사말, 연구 윤리, 오시는 길, 언론 문의) |
| 연구 | `research.html` | projects, areas |
| 프로젝트 상세 | `project.html?id=프로젝트id` | projects, figures, people, publications, tools, news |
| 데이터·도구 | `data-tools.html` | tools |
| 구성원 | `people.html` | people |
| 연구 성과 | `publications.html` | publications, people, areas, tags |
| 소식 | `news.html`, `news-item.html?id=소식id` | news |
| 참여 | `join.html` | opportunities, site (FAQ, 후기) |
| 개인정보 처리 안내 | `privacy.html` | 파일 안의 고정 글 (수정 시 개발 담당에게 요청) |
| 웹 접근성 | `accessibility.html` | 파일 안의 고정 글 |
| 메뉴 전체 | 모든 페이지 | `menu.json` |
| 버튼·안내 문구 | 모든 페이지 | `assets/js/lib/strings.js` (보통 고칠 일이 없음) |

상단 메뉴: 소개 · 연구 · 구성원 · 연구 성과 · 소식·공지 · 참여 (6개, 소식·공지 하위 메뉴 최대 5개, 나머지 4개).

---

## 2. 역할과 승인 (Roles & approvals)

| 역할 | 누구 | 하는 일 |
|---|---|---|
| 승인자 | 연구소장 | `menu.json`, `site.json`, `.github/` 변경 최종 승인 |
| 웹 담당자 | 연구원 1명 (매년 3월 교체) | 내용 PR 검토·병합, 이슈 요청 처리, 월간 점검, 이 안내서 관리 |
| 기여자 | 모든 구성원 | 본인 프로필, 본인 논문, 연구 참여 모집, 프로젝트 소식 작성 |

**CODEOWNERS**란? `.github/CODEOWNERS` 파일에 적힌 사람이 해당 파일 변경을 반드시 검토하도록 GitHub가 강제하는 기능입니다.
메뉴와 기본 정보는 연구소장과 웹 담당자 모두의 승인이 필요합니다.

### 파일별 담당

| 파일 | 담당 |
|---|---|
| `site.json` | 웹 담당자 (연구소장 승인) |
| `menu.json` | 웹 담당자 + 연구소장 |
| `people.json` | 각 구성원 본인 (추가·삭제는 웹 담당자) |
| `publications.json` | 연구소 소속 제1저자 또는 교신저자. **쉬운 요약(summary) 한국어·영어 필수** |
| `projects.json`, `areas.json`, `tools.json`, `figures.json` | 프로젝트 책임자 (웹 담당자 승인) |
| `news.json` | 웹 담당자 (다른 구성원은 이슈 양식으로 요청) |
| `opportunities.json` | 연구 책임자 또는 웹 담당자 |
| `tags.json` | 웹 담당자 |

---

## 3. 업데이트 주기 (Cadence & monthly checklist)

- **소식:** 일이 생긴 뒤 1주 안에. 한 달에 1건 이상이 목표입니다.
- **논문:** 게재 확정 후 2주 안에(학술지 이름 뒤에 "(게재 예정 / forthcoming)"), DOI가 나오면 다시 수정.
- **구성원:** 들어오고 나갈 때마다. 매 학기 **3월 2일, 9월 1일** 전체 점검(졸업생 이동, 직함 수정).
- **연구 참여 모집:** 시작할 때 등록. 모집 중에는 매주 마감일 확인.
- **연구원 모집:** 학기마다 열고 닫기.
- **메뉴:** 분기마다(3·6·9·12월) 검토. 연구소장 승인 PR로만 변경.

### 월간 점검 (매월 첫 월요일, 웹 담당자)

- [ ] `admin/check.html`을 열어 **오류 0개** 확인
- [ ] 상단·하단 메뉴 링크를 모두 눌러 보기
- [ ] 홈 화면 "최근 소식"이 최신인지 확인
- [ ] 마감된 연구 참여 모집 정리 (`open: false`)
- [ ] 예시 항목 개수 확인 (출시 후에는 0개여야 함)

---

## 4. 메뉴 관리 (Managing menus)

메뉴는 `data/menu.json` 한 파일에 있습니다. **배열 순서 = 화면 순서**입니다.

한 항목은 이렇게 생겼습니다.

```json
{ "id": "pub-journal", "label": { "ko": "학술지 논문", "en": "Journal articles" }, "href": "publications.html?type=journal", "visible": true }
```

- **하위 메뉴 추가:** 같은 `children` 안의 항목 하나를 통째로 복사해 붙이고 `id`, `label`, `href`를 바꿉니다. 틀: `admin/templates/menu-item.json`.
- **숨기기:** `"visible": false`로 바꿉니다. 지우지 않아도 됩니다.
- **이름 바꾸기:** `label.ko`와 `label.en`만 바꿉니다.
- **순서 바꾸기:** `{ … }` 블록 전체를 옮기고, 쉼표 위치도 함께 맞춥니다.

제한(검사에서 오류가 납니다)
- 상단 메뉴 최대 **6개**, 하위 메뉴 최대 **4개** (소식·공지에 한해 **5개**), 2단계까지만.
- `href`는 `research.html#areas`처럼 **상대 주소**. `/`로 시작하면 안 됩니다.
- 외부 주소(`https://…`)는 `"external": true`를 함께 씁니다.

절대 바꾸지 말 것
- 상단 메뉴의 `id` (`about`, `research`, `people`, `publications`, `news`, `join`). 각 페이지가 이 값으로 현재 위치를 표시합니다.
- `foot-newsletter` id. 이 링크는 소식지 설정(`site.json`의 `newsletter`)에 따라 자동으로 바뀝니다.

필터가 걸린 하위 메뉴 주소에 쓰는 이름: 연구 성과 `?type=journal|conference|report`, 소식 `?category=notice|news|event|media|award`, 연구 `?area=영역id&status=active`, 구성원 `?role=faculty|researchers|grad|undergrad|collaborators|alumni`.

**연구 참여하기 버튼**(헤더 오른쪽)은 `menu.json`의 `cta.visible`이 true이고, `site.json`의 `participation.showHeaderCta`가 true이며, **모집 중인 연구가 1개 이상일 때만** 자동으로 나타납니다.

---

## 5. 콘텐츠 추가하기 (Adding content)

모든 항목에 공통으로 쓰는 규칙
- 한국어·영어 짝: `{ "ko": "한국어", "en": "English" }`. 영어를 아직 못 쓰면 `""`로 두면 한국어가 대신 나옵니다.
- 문단 여러 개: `{ "ko": ["첫 문단", "둘째 문단"], "en": ["…", "…"] }`.
- 날짜: `"2027-03-02"` (YYYY-MM-DD). 프로젝트 기간과 도구 공개일은 `"2027-03"`도 됩니다.
- `id`: 영문 소문자, 숫자, 하이픈만. 예: `researcher-h`. **한번 공개한 id는 바꾸지 않습니다** (링크가 깨집니다).
- 목록은 **최신 항목이 위**로 오도록 `"items": [` 바로 다음에 붙입니다.
- 실제 내용에는 `"placeholder": false`로 두거나 그 줄을 지웁니다.
- 틀의 `<<필수: …>>`, `<<선택: …>>` 안내 문구는 반드시 지우고 채웁니다. 남아 있으면 검사에서 오류가 납니다.
- 텍스트 안에 `<` 기호(HTML)는 쓸 수 없습니다.

### 5.1 논문·성과 (단계별, GitHub 웹 화면만 사용)

1. 저장소에서 `admin/templates/publication.json`을 열고 **Raw** 버튼 → 전체 선택(Ctrl+A) → 복사(Ctrl+C).
2. `data/publications.json`을 열고 연필 아이콘(**Edit this file**)을 누릅니다.
3. `"items": [` 줄 끝에 커서를 두고 Enter → 붙여 넣기(Ctrl+V) → 붙여 넣은 마지막 `}` 뒤에 **쉼표 `,`** 를 칩니다.
4. 값을 채웁니다.
   - `id`: `연도-제1저자id-핵심어` (예: `2027-researcher-a-trust`)
   - `type`: `journal`(학술지) · `conference`(학술대회) · `preprint` · `report`(보고서) · `book` · `chapter`
   - `authors`: 순서대로. 연구소 구성원은 `{ "person": "researcher-a" }`, 외부 저자는 `{ "name": "Hong, G." }`
   - `doi`: `10.`으로 시작하는 부분만 (`https://doi.org/` 빼고). 없으면 `null`
   - `summary`: **쉬운 요약, 한국어·영어 모두 필수** (아래 "쉬운 요약 쓰는 법")
   - `data`, `code`, `pdf`, `preregistration`: 주소가 있으면 넣습니다. 넣으면 "데이터·코드·사전등록" 배지가 자동으로 붙습니다.
   - `openAccess`: 누구나 무료로 읽을 수 있으면 `true`
   - 모르는 선택 항목은 `""` 또는 `null`로 둡니다.
5. 오른쪽 위 **Commit changes…** → **Create a new branch for this commit** 선택, 이름 `content/pub-2027-researcher-a-trust` → **Propose changes** → **Create pull request**. 확인 목록을 체크합니다.
6. 몇십 초 뒤 `validate` 검사 결과가 나옵니다.
   - 초록색: 웹 담당자에게 검토를 요청합니다.
   - 빨간색: **Details**를 눌러 오류 메시지(파일 · id · 항목)를 읽고, 같은 브랜치에서 다시 연필로 고칩니다.
7. 웹 담당자가 **Merge**하면 1–3분 뒤 사이트에 반영됩니다. 안 보이면 Ctrl+F5로 새로고침합니다.
8. 합친 뒤 실수를 발견하면: 합쳐진 PR 화면 → **Revert** → 새로 생긴 PR을 합칩니다.

#### 쉬운 요약 쓰는 법 (Plain summary)

연구소 사이트의 가장 중요한 특징입니다. 기자, 시민, 다른 분야 연구자가 초록을 읽지 않아도 이해할 수 있어야 합니다.
- 2–3문장, 한국어 280자 / 영어 320자 이내.
- 한 문장은 40자(영어 20단어) 안팎. 합니다체로 씁니다.
- 첫 문장은 **질문**, 다음은 **무엇을 했는지**, 마지막은 **무엇을 알았는지**.
- 전문 용어는 처음 나올 때 풀어 씁니다. 예: "패널 조사(같은 사람을 여러 번 조사하는 방법)".
- 숫자는 단위와 함께: "응답자 1,200명", "15%포인트".
- 과장하지 않습니다. "증명했다" 대신 "확인했다", "~일 수 있다".
- 영어 제목과 요약은 문장형 대소문자(Sentence case)로 씁니다.

예) "잘못된 건강 정보를 본 뒤 정정 메시지를 보면 신뢰가 회복될까요? 1,200명을 대상으로 실험한 결과, 근거와 출처를 함께 밝힌 정정 메시지가 가장 효과적이었습니다."

### 5.2 구성원 (`people.json`, 틀: `person.json`)

- `role`: `director`(연구소장) · `faculty`(교수) · `postdoc` · `researcher` · `staff`(연구지원) · `phd` · `ms` · `undergrad` · `collaborator`
- `areas`: 첫 번째 분야의 색이 아바타 배경색이 됩니다.
- `photo`: v1에서는 비워 둡니다(이니셜 원형 아바타). 사진을 쓰려면 7장의 규칙과 본인 동의가 필요합니다.
- `email`: **본인이 동의한 경우에만** 넣습니다.
- `order`: 같은 역할 안에서 순서(작을수록 앞). 보통 100.

### 5.3 소식·행사·언론 (`news.json`, 틀: `news.json`, `event.json`, `media.json`)

- `category`: `news`(연구소 소식) · `event`(행사) · `media`(언론 보도) · `award`(수상)
- `id`: `게시일-영문요약` (예: `2027-03-02-new-members`)
- 행사는 `event` 블록이 필수: `"start": "2027-04-10T14:00"`. 시작 시각이 지나면 "다가오는 행사"에서 자동으로 빠지고 목록에 남습니다.
- 언론 보도는 `externalUrl`(기사 주소)과 `outlet`(언론사 이름)을 넣으면 카드가 기사로 바로 연결됩니다.
- `pinned: true`는 홈 화면 맨 앞에 고정합니다. **1개만** 가능합니다.

### 5.4 연구 참여 모집 (`opportunities.json`, 틀: `study.json`)

- **IRB 승인 후에만** 올립니다. `irb`에 승인번호를 넣습니다.
- `url`: 외부 설문 주소. 사이트에서는 "외부 사이트" 표시와 함께 새 창으로 열립니다.
- `closes`(마감일)가 지나면 자동으로 사라집니다. 일찍 닫으려면 `"open": false`.
- 모집 중인 연구가 있으면 헤더에 "연구 참여하기" 버튼이 자동으로 나타납니다.

### 5.5 프로젝트·데이터·도구 (`projects.json`, `tools.json`, `figures.json`)

- 프로젝트 `status`: `active`(진행 중) · `planned`(예정) · `completed`(완료). 완료된 프로젝트는 목록에서 접힌 묶음으로 자동 이동합니다.
- 프로젝트의 `publications`, `tools`, `news`에 id를 넣으면 상세 페이지 "결과물"에 나옵니다. 반대로 논문 쪽 `projects`에 넣어도 자동으로 연결됩니다.
- 그래프: `figures.json`에 값을 넣고, 프로젝트의 `figure`에 그 id를 적습니다. 제목은 "무엇을 알았는지" 한 문장으로 씁니다.
- 도구 `access`: `open`(공개) · `on-request`(요청 시) · `restricted`(제한). 다운로드 수는 표시하지 않습니다.

### 5.6 모집 공고 (`opportunities.json`, 틀: `position.json`)

- 모집 중인 공고가 있으면 홈 화면 아래 "함께 연구할 사람을 찾습니다" 띠가 자동으로 나타납니다. 없으면 "상시 지원 안내"로 바뀝니다.
- 마감 14일 전부터 "마감 임박" 표시가 자동으로 붙습니다.

### 5.7 뉴스레터 링크 (`site.json`의 `newsletter`)

- 외부 소식지 서비스를 쓰게 되면 `"newsletter": { "url": "https://…", "visible": true }`.
- 그 전까지는 "메일로 소식 받기 신청" 메일 링크가 대신 나옵니다.

---

## 6. 졸업생·지난 소식 정리 (Archiving)

자동으로 처리되는 것: 지난 행사, 마감된 모집, 완료된 프로젝트 묶음, 홈 화면 최신 소식 3건.

사람이 할 일 (졸업·퇴임 시, 틀: `alumni-update.json`)
1. `people.json`에서 그 사람의 `"status": "current"` → `"alumni"`.
2. `"left": 2027`, `"degree"`(예: 석사, 2025–2027), `"currentPosition"`(현재 소속) 채우기.
3. `email`은 본인이 원하지 않으면 `""`로 지우기.

항목은 지우지 않습니다. 소식은 연도 필터로 언제든 찾을 수 있습니다.

---

## 7. 이미지 규칙 (Images)

- 위치: 구성원 `assets/img/people/`, 소식 `assets/img/news/`, 프로젝트 `assets/img/projects/`.
- 파일 이름: 항목 id와 같게, 소문자 (예: `researcher-a.jpg`). 대소문자가 다르면 GitHub Pages에서 안 보입니다.
- 크기: 사진 400×400 (150KB 이하), 소식·프로젝트 1200×675 (250KB 이하). 무료 이미지 압축 도구로 줄인 뒤 올리세요.
- 형식: JPG 또는 WebP.
- **대체 텍스트 필수:** 소식 이미지는 `imageAlt`에 무엇이 보이는지 한 문장으로 씁니다.
- **동의 필수:** 얼굴이 나오는 사진은 본인 동의를 받은 것만 씁니다.
- 대학 로고는 대학의 허가를 받기 전까지 쓰지 않습니다.
- 올리는 방법: 저장소에서 해당 폴더 → **Add file › Upload files** → 같은 브랜치에 커밋.

### 7-1. 첫 화면·소식 카드 사진 (크기 자동 변환)

첫 화면 큰 이미지와 소식 카드 사진은 화면 크기별로 여러 장을 만들어 두면, 휴대폰은 작은 파일을, 큰 모니터는 선명한 파일을 받습니다. 이 작업은 스크립트가 자동으로 합니다. (컴퓨터에 Python과 Pillow가 필요합니다: `python -m pip install Pillow`)

1. 원본 사진을 저장소의 `photos/` 폴더에 넣습니다. 원본은 GitHub에 올라가지 않습니다.
   - 첫 화면용: 가로로 긴 사진, 가로 2560픽셀 이상. 위아래가 잘리므로 주요 피사체는 가운데에서 약간 오른쪽에 둡니다.
   - 카드용: 가로 1200픽셀 이상. 8:5 비율로 잘려 보입니다.
   - 파일 이름은 영문 소문자를 권합니다 (예: `seminar-2026.jpg`). 한글 이름은 `photo-1a2b3c4d.jpg` 같은 이름으로 바뀝니다.
2. 저장소 폴더에서 `python scripts/photos.py` 를 실행합니다.
   - `assets/img/photos/` 에 400~3200픽셀 JPG·WebP가 만들어지고, 휴대폰 사진의 회전이 바로잡히며, **촬영 위치(GPS) 등 메타데이터는 지워집니다.**
   - 화면에 나온 경로(예: `assets/img/photos/seminar-2026.jpg`)를 복사합니다.
3. 경로를 넣습니다.
   - 첫 화면: `data/site.json` 에 `"heroImage": "assets/img/photos/seminar-2026.jpg"`
   - 소식 카드: `data/news.json` 해당 항목의 `"image"` (그리고 `imageAlt`)
4. `assets/img/photos/` 폴더 전체와 바꾼 JSON을 커밋합니다.

사진을 바꾸려면 `photos/` 의 원본을 바꾸고 다시 실행하고, 빼려면 원본을 지우고 다시 실행합니다(만들어진 파일도 지워집니다).

---

## 8. 예시 콘텐츠 교체 (Replacing placeholders)

1. 각 JSON 파일에서 `"placeholder": true` 를 검색해 실제 내용으로 바꾸고, 바꾼 항목은 `placeholder` 줄을 지웁니다.
2. 제목, 기관명, 학술지·언론사 이름 앞의 `[예시]` / `[Example]` 을 지웁니다.
3. 예시 이메일(`@example.org`), 예시 DOI(`10.5555/example.…`), 예시 주소(`https://example.org/…`)를 실제 값으로 바꿉니다.
4. 모든 예시를 바꾼 뒤 `site.json`의 `"placeholderMode": true` → `false`. (예시 항목이 하나라도 남아 있으면 검사에서 **오류**가 나서 출시를 막습니다.)
5. 나머지 출시 작업(검색 노출 허용 등)은 [docs/LAUNCH.md](docs/LAUNCH.md)를 따라 개발 담당과 함께 합니다.

---

## 9. JSON 문법 주의사항 (JSON pitfalls)

가장 흔한 실수 7가지입니다.

| 실수 | 틀림 | 맞음 |
|---|---|---|
| 항목 사이 쉼표 빠짐 | `{ … } { … }` | `{ … }, { … }` |
| 마지막 항목 뒤 쉼표 | `[ "a", "b", ]` | `[ "a", "b" ]` |
| 둥근 따옴표 | `“제목”` | `"제목"` (워드·한글에서 복사하면 생김) |
| 작은따옴표 | `'제목'` | `"제목"` |
| 주석 | `// 메모` | JSON에는 주석을 쓸 수 없습니다 |
| 괄호 짝 | `{ "ko": "a"` | `{ "ko": "a" }` |
| 숫자·참거짓에 따옴표 | `"year": "2027"`, `"open": "true"` | `"year": 2027`, `"open": true` |

- 글 안에 큰따옴표를 쓰려면 `\"` 로 씁니다. 줄바꿈은 쓰지 말고 문단을 배열로 나눕니다.
- **검사 메시지 읽는 법:** `[publications.json · 2027-researcher-a-trust · summary.en] 쉬운 요약은 한국어와 영어 모두 필수입니다` → 파일 · 항목 id · 고칠 칸 순서입니다.
- JSON 문법 오류는 "○번째 줄, ○번째 칸 근처"를 알려 줍니다. 그 줄과 **바로 윗줄**의 쉼표·따옴표를 확인하세요.

---

## 10. 이슈 양식으로 요청하기 (Requests without editing)

JSON을 직접 고치기 어렵다면 저장소의 **Issues › New issue**에서 양식을 고르세요. 웹 담당자가 대신 올립니다.

- 소식 등록 요청 (`news-request`)
- 연구 성과 추가 요청 (`publication-add`)
- 프로필 수정 요청 (`profile-update`)
- 연구 참여자 모집 등록 (`study-recruit`)
- 메뉴 변경 제안 (`menu-change`)

웹 담당자는 요청을 PR로 만들고 PR 설명에 `Closes #이슈번호`를 적습니다.

---

## 11. 검토와 배포 (Review & deploy)

1. 기여자: 새 브랜치에 수정 → PR 생성 → 확인 목록 체크.
2. GitHub가 자동으로 `validate` 검사를 실행합니다 (약 30초).
3. 웹 담당자(메뉴·기본 정보는 연구소장도)가 화면 미리보기 또는 내용으로 검토 → **Approve** → **Merge**.
4. GitHub Pages가 1–3분 안에 배포합니다. 브라우저 캐시 때문에 최대 10분 걸릴 수 있습니다 (Ctrl+F5).
5. 되돌리기: 합쳐진 PR → **Revert** → 새 PR 병합.

`main` 브랜치에는 직접 커밋할 수 없도록 보호되어 있습니다.

---

## 12. 미리보기 (Local preview)

내 컴퓨터에서 먼저 보고 싶을 때(선택 사항):
1. Python 3을 설치합니다 (python.org).
2. 저장소를 내려받아 `preview.bat`을 더블클릭합니다. 브라우저에서 `http://localhost:8000/` 이 열립니다.
3. `http://localhost:8000/admin/check.html` 에서 데이터 검사를 할 수 있습니다.

`index.html`을 그냥 더블클릭하면 "목록을 불러오지 못했습니다"가 나옵니다. 브라우저 보안 때문이며 고장이 아닙니다. 반드시 `preview.bat`으로 여세요.

---

## 13. 개인정보·접근성 (Privacy & accessibility)

- 이름, 사진, 이메일은 **본인 동의**가 있을 때만 올립니다. 졸업생 이메일은 기본적으로 지웁니다.
- 연구 참여자 개인정보는 사이트에 절대 올리지 않습니다. 설문은 외부 설문 시스템에서만 받습니다.
- 이미지에는 대체 텍스트를 반드시 씁니다. 그래프에는 제목(무엇을 알았는지)과 출처를 씁니다.
- 분석 도구(방문자 추적), 외부 글꼴, 지도·동영상 삽입은 쓰지 않습니다. 필요해지면 연구소장 결정 후 `privacy.html`을 먼저 고칩니다.
- 색만으로 정보를 구분하지 않습니다 (상태 표시에 ●○✓ 기호를 함께 씀).

---

## 14. 문제 해결 (Troubleshooting)

| 증상 | 원인 | 해결 |
|---|---|---|
| 페이지에 "목록을 불러오지 못했습니다" | JSON 문법 오류, 또는 `file://`로 열었음 | `admin/check.html`에서 오류 위치 확인 / `preview.bat`으로 열기 |
| 바꾼 내용이 안 보임 | 배포 중이거나 캐시 | 3–10분 기다린 뒤 Ctrl+F5. 저장소 **Actions** 탭에서 배포 완료 확인 |
| 빨간색 `validate` | 규칙 위반 | **Details** → 메시지의 파일·id·항목 수정 |
| 이미지가 안 나옴 | 경로나 대소문자 불일치 | `assets/img/people/researcher-a.jpg` 처럼 소문자로 맞추기 |
| 영어 화면에 "(한국어)" 표시 | 영어 번역이 비어 있음 | 해당 항목 `en` 채우기 |
| 메뉴가 기본 글자 목록으로 보임 | `menu.json` 오류 | `admin/check.html`에서 `menu.json` 오류 확인 |
| 연구 참여 버튼이 안 보임 | 모집 중인 연구 없음, 또는 마감일 지남 | `opportunities.json`의 `open`, `closes` 확인 |
| 사람 카드를 눌러도 링크가 깨짐 | id를 바꿈 | id는 바꾸지 않기. 바꿨다면 논문·프로젝트의 참조도 모두 수정 |

---

## 15. 변경 이력 (Guide changelog)

| 날짜 | 내용 | 작성 |
|---|---|---|
| 2026-12-13 | 첫 판 (예시 콘텐츠 단계) | 사이트 제작 |
