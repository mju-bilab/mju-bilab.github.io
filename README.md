# BILAB — Business Intelligence Lab, Myongji University

명지대학교 산업경영공학과 비즈니스 인텔리전스 연구실(BILAB) 홈페이지입니다.
순수 정적 HTML/CSS/JS로 제작되어 별도의 빌드 과정 없이 바로 배포할 수 있습니다.

## 폴더 구조

```
bilab/
├── index.html          홈 (최신 리포트 · 논문 · 과제 · 소식은 js/home.js가 자동으로 채움)
├── join.html           학부연구생 활동 (메뉴·푸터에는 없고 홈에서만 연결)
├── members.html         People: Director · Members · Alumni 탭 (#director / #members / #alumni)
├── director.html       → members.html#director 로 이동 (예전 링크·명함 QR 호환용)
├── research.html         연구 분야 · 연구 과제
├── report.html         Blue Spot 트렌드 리포트 상세: 표지·요약·이번 호 핵심·관련 리포트 (report.html?w=2026-W44)
├── report-view.html    Blue Spot 트렌드 리포트 PDF 뷰어 (report-view.html?w=2026-W44)
├── lumenizer.html        Lumenizer(연구실 AI 논문 리더) 소개 · 기능 영상
├── publications.html    논문(저널/진행중/학술대회)
├── lectures.html         강의: 이번(다음) 학기 과목과 자료, 다른 학기 과목, 지난 강의
├── bluespot.html         Blue Spot 목록: 리포트·카드뉴스, 산업 분석, 전체 목록과 검색 (아래 "Blue Spot 목록 페이지" 참고)
├── activity.html         Our Lab (분류별 활동 기록과 사진 · 세미나)
├── activity-admin.html   활동 기록·사진 올리기 (메뉴에 없음, GitHub 토큰 필요)
├── data/activity.json    활동 기록과 분류 (activity-admin.html이 고침)
├── contact.html          연락처 · 지도
├── 404.html              오류 페이지 (GitHub Pages가 자동으로 사용)
├── css/style.css       공통 스타일
├── css/home.css        홈과 join.html에서만 쓰는 스타일
├── css/bluespot.css    bluespot.html에서만 쓰는 스타일
├── css/lectures.css    lectures.html에서만 쓰는 스타일
├── css/activity.css    activity.html에서만 쓰는 스타일 (tools/activity에서 빌드, 관리 페이지는 css/activity-admin.css)
├── js/
│   ├── components.js       공통 헤더/푸터, 상단 "질문" 버튼, 모바일 메뉴(모달), 스크롤 효과
│   ├── bilab-chat.js       안내 챗봇 대화창 (상단 "질문" 버튼으로 열림, 상단 줄이 없는 페이지는 떠 있는 버튼)
│   ├── home.js             홈·join.html 자동 목록과 숫자 (리포트, 논문, 과제, 소식, 학생 발표, 졸업생)
│   ├── recruit-data.js     학부연구생 모집 상태와 조건 (여기서만 켜고 끔)
│   ├── main.js             졸업생 렌더링, 논문·구성원 탭 필터, 자동 카운트
│   ├── news-data.js        뉴스·졸업생 데이터 (여기만 수정하면 반영됨)
│   ├── activity.js         활동 페이지 사진첩 (tools/activity에서 빌드, 직접 고치지 않음)
│   ├── activity-admin.js   활동 관리 페이지: 사진 줄이기, GitHub에 커밋
│   ├── lectures-data.js    강의 과목, 학기 날짜, 교과서·강의자료·게임 링크 (여기만 수정하면 반영됨)
│   ├── lectures.js         강의 페이지 렌더링, 날짜에 맞는 학기 고르기
│   ├── insights-data.js    트렌드 리포트·카드뉴스 목록 (매주 여기에 한 줄씩 추가)
│   ├── insights.js         Blue Spot 목록 전체: 주제 고르기, 산업 분석(막대), 전체 목록과 검색, 카드뉴스 창, 돌아온 위치 되살리기
│   ├── reports.js          리포트 표지·카드 공용 헬퍼 (목록·상세 페이지가 함께 사용)
│   ├── report-detail.js    리포트 상세 페이지 (report.html)
│   ├── report-viewer.js    리포트 PDF 뷰어 (report-view.html)
│   ├── theme-colors.js     캔버스 일러스트용 테마별 색상 (라이트/다크 연동)
│   ├── pub-counts.js       논문 수 단일 진실원 (publications.html 마크업을 셈), 다른 페이지를 읽어 오는 getSitePage
│   ├── pub-links.js        논문 PDF·DOI 링크 렌더링
│   ├── hero-network.js     히어로 파티클 네트워크
│   ├── pipeline-graph.js   Research 파이프라인 그래프
│   ├── process-illustration.js  Research 프로세스 일러스트
│   ├── research-interests.js    연구 관심분야 카드 일러스트
│   └── lumenizer.js        Lumenizer 페이지 영상: 화면에 보일 때만 재생, reduced-motion이면 정지
├── files/publications/index.json   논문별 PDF 파일명 + DOI
├── files/reports/        주간 트렌드 리포트 PDF와 표지 (예: 2026-W44.pdf, 2026-W44.jpg)
├── tools/report-cover.py  PDF 첫 쪽으로 리포트 표지 .jpg 만들기 (pip install pymupdf)
├── tools/cover-thumbs.py  목록에 쓰는 표지 그림(pic/*.webp) 만들기 (pip install pillow pymupdf)
├── files/industry/       산업 분석 PDF와 표지 (예: industry-01.pdf, industry-01.jpg)
├── files/cardnews/       주간 카드뉴스 이미지 (예: 2026-W44/01.png, 02.png …)
├── media/lumenizer/      Lumenizer 기능 영상(MP4·WebM)과 포스터 이미지
│                         (paper-reader 저장소의 scripts/demo로 다시 녹화)
└── images/
```

## 콘텐츠가 자동으로 계산되는 항목 (직접 숫자를 쓰지 마세요)

| 화면 | 값 | 계산 근거 |
|---|---|---|
| 홈 국제저널 / 학술대회 논문 | 논문 수 | `publications.html`의 `.pub-item` 개수 |
| 홈 최근 논문 | 위 5건, 심사 중·투고 준비 편수 | `publications.html` 학술대회 목록 순서, Work in Progress의 상태 표시 |
| 홈 연구 과제 | 과제 수, 위 5건 | `research.html`의 `.tl-item` |
| 홈 졸업생, join 졸업 후 진로 | 졸업생 수, 진로 | `ALUMNI_DATA` (`dest`가 `-`이면 진로에서 빠짐) |
| 홈 최신·지난 리포트, 산업 분석 | 맨 위 1건, 다음 3건, PDF가 있는 첫 산업 분석 | `REPORT_DATA`, `INDUSTRY_DATA` 순서. 한 줄 설명은 같은 `week`의 `CARDNEWS_DATA` 요약 |
| 홈 소식 | 맨 위 3건, 나머지는 단추 | `NEWS_DATA` 순서 |
| 홈·join 학생 발표 | 목록과 건수 | 첫 저자 이름이 `members.html`의 구성원이거나 `ALUMNI_DATA`에 있는 학술대회 논문 |
| 홈 연구원 수 | 재학생 수 | `members.html`의 `.person-card` 개수 |
| Members "N명이 함께하고 있습니다" | 재학생 수 | 페이지의 `.person-card` 개수 |
| Publications 요약줄 / 그룹별 건수 | 논문 수 | `pub-counts.js` |

자료를 읽지 못하면 홈과 join.html에는 숫자 대신 목록 페이지로 가는 안내가 나옵니다.
join.html의 "하는 일"과 "다루는 데이터와 방법"은 자동이 아니므로 학생 발표가 늘면 직접 고칩니다.

## Blue Spot 목록 페이지

- 화면은 셋입니다. 리포트·카드뉴스(가장 최근 한 편을 크게, 나머지는 격자로. 주제를 고르면 그 주제만), 산업 분석, 전체 목록(검색, 종류, 주제). 자료는 모두 `js/insights-data.js`에서 나오며, 새 항목을 넣으면 세 화면과 검색에 함께 반영됩니다
- "리포트 읽기"는 본문 읽기 페이지(`report-view.html`)로 바로 갑니다. 소개 페이지(`report.html`)는 읽기 페이지 위의 링크와 예전 주소로 들어갑니다
- 같은 `week`의 리포트와 카드뉴스는 한 장으로 묶입니다. 짝이 없으면 있는 쪽만으로 한 장이 됩니다
- 주제를 비우거나 `REPORT_TOPICS`에 없는 값을 적은 자료는 "그 밖의 자료"에 나옵니다
- 발행일에서 8일이 지나면 "이번 주 새 자료"가 "가장 최근 자료"로 바뀝니다
- 산업 분석은 산업 하나가 카드 하나이고, `pair`로 이어진 보고서와 지도의 단추가 함께 있습니다. "투자 권유나 종목 추천이 아닙니다"는 `bluespot.html`과 `js/insights.js`(산업 분석 맨 위와 카드마다, 전체 목록)에 적혀 있어 늘 보이고, `notice` 전문은 "유의 사항 전문 보기"를 펼치면 나옵니다
- 받는 주소: `#cardnews`(카드뉴스 목록), `#industry`(산업 분석), `?ind=industry-06#industry`(그 산업 카드 자리), `?topic=choice`(그 주제), `?cn=2026-W44#cardnews`(그 호 카드뉴스 창), `?view=all&kind=&topic=&q=`(전체 목록)
- 상단 질문 단추는 산업 분석을 보는 동안(산업 분석 화면, 전체 목록에서 "산업 분석"을 고른 때) 숨기고, 다른 화면으로 돌아오면 다시 보입니다. 산업 분석 상세와 PDF 보기에서도 숨깁니다(`js/reports.js`의 `hideChat`)
- `js/insights.js`나 `css/bluespot.css`를 크게 고치면 `bluespot.html`의 `?v=` 숫자를 둘 다 올립니다. 방문자 브라우저에 남은 예전 파일과 섞이지 않게 하려는 것입니다

### 목록에 쓰는 그림

목록은 표지에서 사진이나 차트 부분만 잘라 둔 그림을 씁니다. 원본은 바꾸지 않고, 손으로 자를 것도 없습니다.

```bash
python tools/cover-thumbs.py
```

- 새 리포트나 산업 분석을 넣거나 표지를 바꾼 뒤 한 번 실행하고, 생긴 `files/reports/pic/`, `files/industry/pic/`의 파일도 함께 올립니다. 카드뉴스만 올릴 때는 필요 없습니다
- 사진이나 차트의 자리를 찾지 못하면 표지 전체를 쓰고 파일 이름을 알려 줍니다. 산업 차트(가로 막대, 세로 막대)는 무엇을 잰 숫자인지 적은 줄, 숫자, 막대, 막대 이름이 모두 들어갈 때만 자릅니다
- 빠뜨려도 원본 표지가 대신 보입니다. 다만 이미 있는 표지를 바꾸고 실행하지 않으면 예전 그림이 계속 보이니 꼭 실행합니다
- `notice`가 없는 산업 분석이 있으면 이름을 알려 줍니다. 그 글에 투자 유의 문구를 넣습니다
- 산업 리포트의 `chart`에는 표지 차트가 무엇을 잰 것인지 적습니다. 목록이 그림 위에 글자로 보여 주고, 그림에서는 그 줄을 뺍니다. `chart`를 넣거나 지운 뒤에는 도구를 다시 실행합니다. 비어 있으면 도구가 이름을 알려 줍니다
- 산업 분석의 막대는 그림이 아니라 `bars`의 값으로 그립니다. 표지에 적힌 이름과 값을 글자 그대로 옮기고, 출처와 주의할 점은 `chart_note`에 적습니다. `bars`를 비우면 잘라 둔 차트 그림이 대신 보이는데 휴대폰에서는 글자를 읽기 어렵습니다. 전체 목록에는 산업 이름만 나옵니다
- 리포트 그림은 PDF 첫 쪽에서 크게 다시 떠서 자릅니다(`pip install pymupdf`). 없으면 작은 표지에서 잘라 흐릿해집니다
- 사진이 "이미지: AI 생성"인 표지가 많아 카드 아래에 그 사실을 적어 두었습니다. 표지를 만드는 방식이 바뀌면 `js/insights.js`의 `AI_NOTE`를 고칩니다

## 학부연구생 모집 켜고 끄기

`js/recruit-data.js` 한 곳에서 바꿉니다. 기본값은 모집하지 않음(`open: false`)입니다.

1. `period`, `who`, `number`, `time`, `benefit`, `submit`, `steps` 가운데 정해진 것만 적습니다. 비워 둔 항목은 화면에 나오지 않습니다
2. `open: true`로 바꾸면 홈, 구성원 페이지, `join.html`의 문구가 함께 모집 중으로 바뀌고 `join.html`에 "모집 안내"가 나옵니다
3. 모집이 끝나면 `open: false`로 되돌립니다

HTML에 적힌 기본 문구는 모집하지 않는 상태입니다. 자바스크립트가 꺼진 브라우저에는 모집 중에도 이 문구가 보입니다.

## 로컬에서 미리보기

Python이 설치되어 있다면 프로젝트 폴더에서:

```bash
python -m http.server 8080
```

이후 브라우저에서 http://localhost:8080 접속.

## GitHub Pages로 배포하기

1. GitHub에 새 저장소 생성 (예: `mju-bilab.github.io` 또는 일반 저장소 + `gh-pages`)
2. 이 폴더 내용을 저장소에 push
3. 저장소 Settings → Pages → Source에서 배포 브랜치(main) 선택
4. (선택) 커스텀 도메인을 쓰려면 저장소에 `CNAME` 파일을 추가하고, 도메인 DNS에 해당 GitHub Pages 주소로 CNAME/A 레코드를 연결

```bash
git init
git add .
git commit -m "Initial BILAB website"
git branch -M main
git remote add origin <your-repo-url>
git push -u origin main
```

## 콘텐츠 업데이트 방법

- **주간 트렌드 리포트 올리기**: PDF를 `files/reports/2026-W44.pdf`처럼 넣고,
  `js/insights-data.js`의 `REPORT_DATA` 배열 **맨 위**에 항목 추가
  (`week`, `date`, `title`, `author`, `summary`, `tags`, `pdf`). 발행일이 가장 최근인 항목이 목록 맨 앞에 나옵니다.
  **끝으로 `python tools/cover-thumbs.py`를 실행하고, 생긴 `files/reports/pic/` 그림도 함께 올립니다**
- **산업 분석 올리기**: PDF를 `files/industry/industry-02.pdf`처럼 넣고
  `python tools/report-cover.py files/industry/industry-02.pdf`로 표지를 만든 뒤,
  `js/insights-data.js`의 `INDUSTRY_DATA` 배열 **맨 위**에 항목 추가. 회사 이름이 나오는 글에는 `notice`(투자 유의 문구)를 꼭 넣습니다.
  표지 차트가 무엇을 잰 것인지는 단위와 함께 `chart`에, 막대의 값은 `bars`에, 출처와 주의할 점은 `chart_note`에 적습니다.
  **끝으로 `python tools/cover-thumbs.py`를 실행하고, 생긴 `files/industry/pic/` 그림도 함께 올립니다.** 빠뜨리면 목록 그림이 404가 되어 표지 전체가 작게 보입니다.
  목록 주소는 `bluespot.html#industry`
- **주간 카드뉴스 올리기**: 이미지를 `files/cardnews/2026-W44/01.png, 02.png …`로 넣고,
  `CARDNEWS_DATA` 배열 **맨 위**에 항목 추가 (`date`, `title`, `author`, `summary`, `slides`).
  `slides`의 첫 장이 목록 커버가 됩니다. 4:5(1080×1350) 이미지 권장.
- **새 소식 추가**: `js/news-data.js`의 `NEWS_DATA` 배열 맨 위에 항목 추가
- **활동 기록·사진 추가**: `https://mju-bilab.github.io/activity-admin.html`에서 활동을 고르거나 새로 만들고 사진을 여러 장 올립니다. 저장하면 GitHub에 바로 커밋되고 1~3분 뒤 활동 페이지에 나옵니다.
  처음 한 번 GitHub 토큰(이 저장소 하나, Contents 읽기·쓰기 권한만)을 만들어야 하며 방법은 그 페이지에 적혀 있습니다. 토큰은 페이지가 저장하지 않습니다.
  사진은 긴 쪽 2400px로 줄이고 촬영 위치 정보를 지운 뒤 작은 그림(긴 쪽 1280px, `-s.jpg`)과 함께 `images/activity/<활동 id>/`에 올라갑니다. 사진 파일은 이 페이지로만 넣고 뺍니다.
  활동의 첫 사진이 행사와 연도 카드의 표지가 됩니다. `표지`로 고른 한 장(`data/activity.json`의 `cover`)이 있으면 그 활동과 연도의 카드에는 그 사진이 나옵니다. 파일 이름 끝의 크기(`-2400x1600`)로 자리를 미리 잡으니 이름을 바꾸지 않습니다.
  지운 사진도 공개 저장소의 변경 기록에는 남습니다. 완전히 없애려면 저장소 기록을 다시 쓰고 GitHub 지원팀에도 요청해야 하니, 올리기 전에 동의를 받습니다.
  **관리 페이지로 올린 뒤 이 저장소를 PC에서 고칠 때는 먼저 `git pull --ff-only`로 받습니다**
- **활동 페이지 화면 고치기**: 연도, 행사, 사진 순으로 들어가는 React 사진첩입니다. `tools/activity/`의 `activity.jsx`와 `activity.css`를 고친 뒤 그 폴더에서 `npm install`, `npm run build`를 실행하면 `js/activity.js`와 `css/activity.css`가 만들어집니다. 올릴 때 `activity.html`의 `?v=` 숫자도 하나 올립니다. 사진이나 기록만 바꿀 때는 빌드가 필요 없습니다
- **활동 분류**: 분류 이름은 `data/activity.json`의 `kinds`에 있습니다(학술대회, 학위수여식, 세미나, 연구실 생활). 기록이 없는 분류는 화면에 나오지 않습니다. `activity.html#commencement`처럼 열면 그 분류만 보입니다
- **구성원 추가/변경**: `members.html`의 `person-card` 블록 복사해서 수정
- **논문 추가**: `publications.html`의 해당 `pub-item` 블록 복사해서 수정 (`data-pub-id`를 고유하게 지정)
- **논문 PDF·DOI 연결**: `files/publications/index.json`에서 해당 `data-pub-id` 항목의 `pdf`(파일명) / `doi` 값을 채우면 제목이 PDF 링크가 되고 DOI 링크가 붙습니다. PDF 파일은 `files/publications/`에 넣으세요
- **강의 자료 올리기**: 파일을 `files/lectures/<과목 id>/`에 넣고 `js/lectures-data.js`의 그 과목 `textbook`(교과서), `slides`(강의자료), `games`(게임)에 한 줄 추가합니다. 적는 형식은 그 파일 맨 위에 있습니다. 게임은 `games/<이름>/index.html`에 넣고 `games`에 `games/<이름>/`을 적습니다.
  GitHub는 100MB가 넘는 파일을 받지 않으니 큰 PPT는 구글 드라이브 공유 주소를 적습니다. 올린 파일은 누구나 받을 수 있으므로 출판사 자료나 허락받지 않은 그림이 든 파일은 올리지 않습니다
- **강의 과목 변경**: 새 과목은 `COURSES`에 추가하고, 맡지 않게 된 과목은 `COURSES`에서 빼서 `PAST_COURSES` 맨 위에 적습니다. 학기는 `LECTURE_TERMS`의 날짜에 따라 바뀌며 `lectures.html?date=2027-09-10`처럼 열면 그 날짜의 화면을 볼 수 있습니다
- **메뉴/링크 변경**: `js/components.js`의 `NAV` 배열 수정 (모든 페이지에 자동 반영).
  `children`을 가진 항목은 드롭다운이 됩니다 (현재 Research ▾ Research Areas / Publications)

## 배포 도메인 설정

메타 태그(`og:url`, `canonical`)와 `404.html`의 링크는 **루트 도메인 배포**를 전제로
`https://mju-bilab.github.io` 를 사용합니다. 도메인이 확정되면 다음 두 곳을 바꾸세요.

1. 각 HTML `<head>`의 `canonical` / `og:url` / `og:image` / `twitter:image`
2. `404.html`은 루트 절대 경로(`/css/style.css`, `/js/...`)를 씁니다 — GitHub Pages가
   `/foo/bar/` 같은 임의 경로에서도 이 파일을 서빙하기 때문입니다. **하위 경로
   배포(`user.github.io/repo/`)로 바꾸면 이 경로들 앞에 `/repo`를 붙여야 합니다.**

## 남은 할 일 (실제 운영 전 확인 필요)

- [x] 지도교수 실제 프로필 사진 적용 (`members.html`)
- [ ] 지도교수 외 구성원 실제 프로필 사진 추가 (현재는 이름 2자 아바타로 대체)
- [ ] Google Scholar 프로필 정확한 URL 연결 (`members.html` Director 탭)
- [x] 연구실 로고 적용 — "bi" 마크, i의 점이 빛나는 원(Blue Spot). 헤더/푸터는 `components.js`의 인라인 SVG(테마·스크롤에 따라 색 변경),
      파비콘 `images/favicon.svg`(브라우저 다크 모드 대응), 512px PNG `images/logo.png`(apple-touch·OG·검색엔진),
      단독 파일 `images/logo.svg`(남색)·`images/logo-white.svg`(흰색). 원본 디자인: Figma "Blue Spot 카드뉴스 템플릿" Logo 페이지
      (디지털 명함 `card/`도 같은 남색·블루 톤과 bi 마크로 통일)
- [ ] Our Lab 활동 사진 추가 (`activity-admin.html`에서)
- [ ] 실제 도메인 연결 여부 결정 (위 "배포 도메인 설정" 참고)
- [x] 공유용 OG 이미지(1200×630) — 사이트 공통 `images/og-image.jpg`, Blue Spot·리포트 페이지 `images/og-bluespot.jpg`.
      Lumenizer·KAEDA·명함은 각자 전용 이미지를 씁니다. 검색엔진용 로고(JSON-LD)는 정사각형 `logo.png` 유지
- [ ] **Lectures 종료 학기 확인** — 아래 2과목은 지난 강의인데 종료 학기가
      기록되어 있지 않아 "YYYY SEASON 개설"로만 표시 중입니다.
      실제 종료 학기를 알려주시면 반영합니다.
      - 텍스트 애널리틱스 (2022 FALL 개설)
      - 테크놀로지 인텔리전스 (2024 SPRING 개설)
- [ ] (선택) Pretendard 셀프 호스팅 — 현재 jsdelivr CDN 사용. CDN 장애 시
      `Malgun Gothic`으로 폴백되며 레이아웃이 흔들립니다
- [x] 국제저널 7편 DOI 연결 (`files/publications/index.json`)
- [ ] 논문 PDF 추가 — 공개 가능한 파일만(오픈 액세스 또는 저자 최종 원고). Sustainability 2023은 CC BY라
      바로 올릴 수 있음. 학회 발표·진행 중 연구의 DOI/PDF도 필요 시 같은 파일에 추가
