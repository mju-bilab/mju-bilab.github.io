/* 첫 화면(index.html)과 학부연구생 활동 페이지(join.html)의 자동 목록과 숫자.

   원본은 한 곳씩입니다. 여기에는 제목이나 숫자를 적지 않습니다.
     리포트, 산업 분석   js/insights-data.js
     소식, 졸업생        js/news-data.js
     논문, 학생 발표     publications.html 의 .pub-item
     연구 과제           research.html 의 .tl-item
     연구원 수           members.html 의 .person-card

   HTML의 [data-auto] 상자에는 목록 페이지로 가는 기본 안내(.fallback)가 들어
   있습니다. 자료를 읽으면 그 자리를 채우고, 읽지 못하면 안내를 그대로 보여
   줍니다. 숫자는 읽은 뒤에만 문장에 넣습니다. */
(function () {
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
    );
  // 화면에 보이는 글에는 짧은 대시만 씁니다 (CLAUDE.md)
  const clean = (s) => String(s || "").replace(/[\u2013\u2014\u2015]/g, "-").replace(/\s+/g, " ").trim();

  // html 이 비어 있으면 기본 안내를 남깁니다.
  function fill(name, html) {
    const box = document.querySelector(`[data-auto="${name}"]`);
    if (!box) return;
    if (html) box.innerHTML = html;
    box.dataset.done = html ? "ok" : "fail";
  }
  function setFact(name, n, unit) {
    $$(`[data-fact="${name}"]`).forEach((el) => {
      if (n) el.textContent = n + unit;
      else el.remove();
    });
  }
  function setText(id, text) {
    const el = document.getElementById(id);
    if (el && text) el.textContent = text;
  }

  /* ---------- 리포트 ---------- */
  const cover = (src, w, h, attrs) =>
    `<span class="cover">${src ? `<img src="${esc(src)}" width="${w}" height="${h}" alt="" ${attrs} onerror="this.remove()">` : ""}</span>`;

  function reportsHTML() {
    const B = window.BlueSpot;
    if (!B || typeof REPORT_DATA === "undefined" || !REPORT_DATA.length) return "";
    const [r, ...rest] = REPORT_DATA;
    const cards = typeof CARDNEWS_DATA === "undefined" ? [] : CARDNEWS_DATA;
    const cn = cards.find((c) => c.week === r.week);
    const industry = typeof INDUSTRY_DATA === "undefined" ? null : INDUSTRY_DATA.find((x) => x.pdf);
    const url = esc(B.detailURL(r));
    const author = B.authorOf(r);
    const meta = [
      `<time>${esc(r.date)}</time>`,
      author && esc(author),
      r.pages && `${esc(r.pages)}쪽`,
      r.minutes && `읽는 시간 약 ${esc(r.minutes)}분`,
    ].filter(Boolean).join(" · ");
    const points = (r.highlights || []).slice(0, 2);
    const prev = rest.slice(0, 3);

    return `<div class="report-grid">
      <a class="report-cover" href="${url}" tabindex="-1" aria-hidden="true">${cover(B.coverOf(r), 720, 1019, "")}</a>
      <article class="report-main">
        <div class="report-head"><p class="meta">${meta}</p><h3><a href="${url}">${esc(r.title)}</a></h3></div>
        <div class="report-body">
          <p class="deck${cn && cn.summary ? "" : " long"}">${esc((cn && cn.summary) || r.summary)}</p>
          ${points.length ? `<ul class="points">${points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
          <div class="report-actions">
            <a href="${url}" class="btn btn-primary">리포트 읽기</a>
            ${cn ? `<a href="${esc(B.listURL("cardnews", r.week))}" class="btn btn-outline">카드뉴스로 보기</a>` : ""}
          </div>
        </div>
      </article>
      <div class="report-prev">
        ${prev.length ? `<h3>지난 리포트</h3><ul>${prev.map((p) => `
          <li><a href="${esc(B.detailURL(p))}">${cover(B.coverOf(p), 56, 75, 'loading="lazy"')}<span><time>${esc(p.date)}</time><b>${esc(p.title)}</b></span></a></li>`).join("")}</ul>` : ""}
        ${industry ? `<a class="industry" href="${esc(B.detailURL(industry))}"><small>산업 분석 <time>${esc(industry.date)}</time></small>${B.kickerHTML(industry)}<b>${esc(industry.title)}</b></a>` : ""}
      </div>
    </div>`;
  }

  // insights-data.js 는 커서 async 로 따로 받습니다. 상단 줄과 나머지 구역은 기다리지 않습니다.
  function initReports() {
    const script = document.getElementById("insightsData");
    if (!script) return;
    const draw = () => {
      const html = reportsHTML();
      fill("reports", html);
      if (html) setText("reportAll", `리포트 ${REPORT_DATA.length}편 모두 보기`);
    };
    if (typeof REPORT_DATA !== "undefined" || script.dataset.failed) draw();
    else {
      script.addEventListener("load", draw);
      script.addEventListener("error", draw);
    }
  }

  /* ---------- 논문, 과제 ---------- */
  function readPubs(doc, group) {
    return $$(`[data-pub-group="${group}"] .pub-item`, doc).map((el) => {
      const text = (sel) => {
        const node = el.querySelector(sel);
        if (!node) return "";
        const copy = node.cloneNode(true);
        $$(".pub-scope", copy).forEach((x) => x.remove()); // "Domestic" 표시
        return clean(copy.textContent);
      };
      const authors = text(".authors").replace(/\*/g, "");
      return {
        year: text(".py"),
        title: text("h4"),
        venue: text(".jinfo"),
        authors,
        first: authors.split(",")[0].trim(),
        lang: el.getAttribute("lang") || "",
      };
    });
  }

  const paperHTML = (p, inline) => `
    <li><span class="yr">${esc(p.year)}</span><div${p.lang ? ` lang="${esc(p.lang)}"` : ""}><h3>${esc(p.title)}</h3>${
      inline ? `<p>${esc(p.venue)} · ${esc(p.authors)}</p>` : `<p>${esc(p.venue)}</p><p class="by">${esc(p.authors)}</p>`
    }</div></li>`;
  const papersHTML = (list, inline) => `<ol class="paper-list">${list.map((p) => paperHTML(p, inline)).join("")}</ol>`;

  function wipNote(doc) {
    const count = (cls) => $$(`[data-pub-group="wip"] .status-pill.${cls}`, doc).length;
    const review = count("review");
    const ready = count("ready");
    if (review && ready) return `학술지 논문은 ${review}편이 심사 중이고 ${ready}편이 투고를 앞두고 있습니다.`;
    if (review) return `학술지 논문 ${review}편이 심사 중입니다.`;
    if (ready) return `학술지 논문 ${ready}편이 투고를 앞두고 있습니다.`;
    return "";
  }

  function readProjects(doc) {
    return $$(".timeline .tl-item", doc).map((el) => {
      const text = (sel) => clean((el.querySelector(sel) || {}).textContent);
      return { period: text(".period"), title: text("h4"), org: text(".org"), people: $$(".people span", el).length };
    });
  }

  const projectsHTML = (list) => list.length
    ? `<ul class="project-list">${list.slice(0, 5).map((p) =>
        `<li><p class="meta">${esc(p.period)}</p><h3>${esc(p.title)}</h3><p>${esc(p.org)}</p></li>`).join("")}</ul>`
    : "";

  function projectSentence(list) {
    const joined = list.filter((p) => p.people).length;
    if (!joined) return "";
    const p = list[0];
    return (joined === list.length
      ? `공개된 연구 과제 ${list.length}건 모두에 학생이 참여했습니다.`
      : `공개된 연구 과제 ${list.length}건 가운데 ${joined}건에 학생이 참여했습니다.`) +
      ` 가장 최근 과제는 ${p.org}의 "${p.title}"(${p.period})입니다.`;
  }

  /* ---------- 학생 발표: 첫 저자가 지금 구성원이거나 졸업생인 학술대회 논문 ---------- */
  const memberCards = (doc) => (doc ? $$('[data-member-group="members"] .person-card', doc) : []);

  function studentPapers(pubs, members) {
    if (!pubs || !memberCards(members).length || typeof ALUMNI_DATA === "undefined") return [];
    const names = new Set([
      ...memberCards(members).map((c) => clean((c.querySelector("h4") || {}).textContent)),
      ...ALUMNI_DATA.map((a) => a.name),
    ]);
    return readPubs(pubs, "conf").filter((p) => names.has(p.first));
  }

  function homeJoinText(members, papers) {
    const n = memberCards(members).length;
    const thisYear = new Date().getFullYear();
    const held = papers.filter((p) => Number(p.year) <= thisYear); // 열리기 전인 학회는 세지 않음
    const latest = Math.max(0, ...held.map((p) => Number(p.year)));
    const inYear = held.filter((p) => Number(p.year) === latest);
    const society = inYear.every((p) => p.venue.includes("대한산업공학회")) ? "대한산업공학회 " : "";
    return (n ? `지금 ${n}명의 연구원이 함께하고 있으며 ` : "") + "주제 세미나를 매주 1회 진행합니다." +
      (inYear.length ? ` ${latest}년에는 학생들이 ${society}학술대회에서 ${inYear.length}건을 발표했습니다.` : "");
  }

  // 가장 최근 연도는 펼쳐 두고 그 이전은 접습니다.
  function studentPapersHTML(papers) {
    if (!papers.length) return "";
    const recent = papers.filter((p) => p.year === papers[0].year);
    const older = papers.filter((p) => p.year !== papers[0].year);
    const years = older.map((p) => Number(p.year));
    const from = Math.min(...years);
    const to = Math.max(...years);
    const range = from === to ? `${from}년` : `${from}년부터 ${to}년까지`;
    return papersHTML(recent, true) +
      (older.length ? `<details class="older"><summary>${range} 발표 ${older.length}건 보기</summary>${papersHTML(older, true)}</details>` : "");
  }

  /* ---------- 소식, 졸업생 ---------- */
  function initNews() {
    const shown = 3;
    const list = typeof NEWS_DATA === "undefined" ? [] : NEWS_DATA;
    const rest = list.length - shown;
    fill("news", list.length ? `<ul class="news-min" id="newsMin">${list.map((n, i) =>
      `<li${i < shown ? "" : " hidden"}><time>${esc(n.date)}</time><p>${esc(n.text)}</p></li>`).join("")}</ul>${
      rest > 0 ? `<button type="button" class="btn btn-outline" id="newsMore">지난 소식 ${rest}건 더 보기</button>` : ""}` : "");
    const more = document.getElementById("newsMore");
    if (more) more.addEventListener("click", () => {
      const items = $$("#newsMin li[hidden]");
      items.forEach((li) => { li.hidden = false; });
      more.remove();
      items[0].tabIndex = -1;
      items[0].focus({ preventScroll: true });
    });
  }

  function careersHTML() {
    if (typeof ALUMNI_DATA === "undefined") return "";
    const open = ALUMNI_DATA.filter((a) => a.dest && a.dest !== "-");
    if (!open.length) return "";
    return `<p>졸업생 ${ALUMNI_DATA.length}명 가운데 ${open.length}명의 진로를 공개하고 있습니다. <a href="members.html#alumni">졸업생 목록 보기</a></p>
      <ul>${[...new Set(open.map((a) => a.dest))].map((d) => `<li>${esc(d)}</li>`).join("")}</ul>`;
  }

  /* ---------- 연구 분야 그림: 가까이 내려왔을 때 받습니다. 휴대폰 폭에서는 그림을 숨기므로 받지 않습니다 ---------- */
  function initAreaArt() {
    const canvas = document.querySelector(".area-grid .ri-canvas");
    if (!canvas || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const s = document.createElement("script");
      s.src = "js/research-interests.js";
      document.body.appendChild(s);
    }, { rootMargin: "300px 0px" });
    io.observe(canvas);
  }

  document.addEventListener("DOMContentLoaded", () => {
    initReports();
    initNews();
    initAreaArt();
    fill("careers", careersHTML());
    setFact("alumni", typeof ALUMNI_DATA === "undefined" ? 0 : ALUMNI_DATA.length, "명");

    const page = window.getSitePage || (() => Promise.resolve(null));
    const pubsReady = page("publications.html");

    page("research.html").then((doc) => {
      const list = doc ? readProjects(doc) : [];
      setFact("projects", list.length, "건");
      fill("projects", projectsHTML(list));
      setText("projectText", projectSentence(list));
    });

    pubsReady.then((doc) => {
      const conf = doc ? readPubs(doc, "conf") : [];
      const note = doc ? wipNote(doc) : "";
      setFact("refereed", doc ? readPubs(doc, "refereed").length : 0, "편");
      setFact("conf", conf.length, "건");
      fill("papers", conf.length ? papersHTML(conf.slice(0, 5)) +
        (note ? `<p class="list-note">${note} <a href="publications.html#wip">목록 보기</a></p>` : "") : "");
    });

    Promise.all([pubsReady, page("members.html")]).then(([pubs, members]) => {
      const papers = studentPapers(pubs, members);
      setText("joinText", homeJoinText(members, papers));
      fill("student-papers", studentPapersHTML(papers));
      if (papers.length) {
        const first = Math.min(...papers.map((p) => Number(p.year)));
        setText("studentCount", `${first}년부터 학생이 첫 번째 저자로 발표한 연구는 ${papers.length}건입니다.`);
      }
    });
  });
})();
