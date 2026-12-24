/* Blue Spot 목록 페이지(bluespot.html): 리포트·카드뉴스(주제를 골라 넘겨 보기), 산업 분석, 전체 목록과 검색, 카드뉴스 창.
   자료: js/insights-data.js, 공용 함수: js/reports.js (window.BlueSpot), 모양: css/bluespot.css */
(function () {
  "use strict";

  const B = window.BlueSpot || {}; // 파일을 받지 못하면 start()가 안내 글을 보여 준다
  const esc = B.esc;
  const $ = (s, el) => (el || document).querySelector(s);
  const $$ = (s, el) => [...(el || document).querySelectorAll(s)];

  const REPORTS = typeof REPORT_DATA === "undefined" ? [] : REPORT_DATA;
  const CARDS = typeof CARDNEWS_DATA === "undefined" ? [] : CARDNEWS_DATA;
  const INDUSTRY = typeof INDUSTRY_DATA === "undefined" || !B.pairOf ? [] : INDUSTRY_DATA;
  const TOPICS = typeof REPORT_TOPICS === "undefined" ? [] : REPORT_TOPICS;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const glide = () => (still.matches ? "instant" : "smooth");
  const listOf = (x) => [].concat(x || []);

  /* ---------- 자료 묶기 ---------- */
  // 같은 week의 리포트와 카드뉴스는 한 묶음. 짝이 없거나, week를 비웠거나, 같은 week가 또 있으면 따로 한 장이 된다
  const ETC = "etc";
  const TOPIC_LIST = [...TOPICS, { id: ETC, name: "그 밖의 자료" }]; // 주제를 비웠거나 목록에 없는 주제를 적은 자료
  const WEEKLY = (() => {
    const by = new Map();
    const add = (kind, x, i) => {
      let id = x.week || `${kind}-${i}`;
      while (by.has(id) && by.get(id)[kind]) id += "-2";
      by.set(id, { ...(by.get(id) || { id }), [kind]: x });
    };
    REPORTS.forEach((r, i) => add("report", r, i));
    CARDS.forEach((c, i) => (c.slides || []).length && add("cards", c, i));
    return [...by.values()]
      .map((x) => {
        const a = x.report || x.cards;
        const topics = listOf(a.topic).filter((id) => TOPICS.some((t) => t.id === id));
        return { ...x, date: a.date, title: a.title, topics: topics.length ? topics : [ETC] };
      })
      .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)); // 같은 날은 적힌 순서 그대로
  })();
  // 주제 단추. 맨 앞은 주제를 고르지 않은 전체 최신순
  const TILES = [
    { id: "", name: "전체 최신순", items: WEEKLY },
    ...TOPIC_LIST.map((t) => ({ ...t, items: WEEKLY.filter((x) => x.topics.includes(t.id)) })).filter((t) => t.items.length),
  ];
  const tileOf = (id) => TILES.find((t) => t.id === id) || TILES[0];

  // 산업 하나 = 보고서와 지도. pairOf 는 reports.js 의 짝 찾기 그대로
  const GROUPS = (() => {
    const seen = new Set(), out = [];
    INDUSTRY.forEach((r) => {
      if (seen.has(r)) return;
      const other = B.pairOf(r, INDUSTRY);
      [r, other].forEach((x) => x && seen.add(x));
      const pair = [r, other].filter(Boolean); // 짝이 없으면 하나만으로 산업 하나가 된다
      const report = pair.find((x) => x.pdf) || pair.find((x) => !x.page), map = pair.find((x) => x !== report);
      const name = map && map.page ? B.listTitle(map).replace(/ 산업 지도$/, "")
        : report.tab ? report.tab.split(" · ").slice(1).join(" · ") || report.tab : listOf(report.tags)[0] || report.title;
      out.push({ id: r.week, name, report, map });
    });
    return out;
  })();

  const nameOf = (r) => { const g = GROUPS.find((x) => x.report === r || x.map === r); return g ? g.name : ""; };

  /* ---------- 카드 한 장 ---------- */
  // 그림: 표지에서 사진이나 차트만 잘라 둔 것(files/reports/2026-W44.jpg → files/reports/pic/2026-W44.webp, tools/cover-thumbs.py)
  // → 없으면 원본 표지 → 그것도 없으면 바탕색
  const picOf = (src) => src.replace(/^(files\/(?:reports|industry)\/)([^/]+)\.\w+$/, "$1pic/$2.webp");
  const FALLBACK = "if(this.dataset.full){this.src=this.dataset.full;delete this.dataset.full}else this.remove()";
  const img = (full, near, alt = "") => {
    if (!full) return "";
    const src = picOf(full);
    return `<img ${near ? "data-src" : 'loading="lazy" src'}="${esc(src)}"${src === full ? "" : ` data-full="${esc(full)}"`} alt="${esc(alt)}" decoding="async" onerror="${FALLBACK}">`;
  };
  // loading="lazy" 만으로는 가로로 숨은 그림까지 처음에 모두 받아서, 넘기는 줄 안의 그림은 직접 고른다
  const load = (el) => { el.src = el.dataset.src; el.removeAttribute("data-src"); };
  const loader = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { loader.unobserve(e.target); load(e.target); } }),
        { rootMargin: "300px 0px", scrollMargin: "0px 400px" })
    : null;
  const loadNear = (root) => $$("img[data-src]", root).forEach((el) => (loader ? loader.observe(el) : load(el)));

  // 주된 단추는 리포트를 바로 펴는 "리포트 읽기". 누르는 자리를 카드 전체로 넓힌다. 카드뉴스 단추는 그 위에 따로 놓인다
  const readURL = (r) => (r.pdf ? B.viewerURL(r) : r.page || B.detailURL(r));
  function weeklyActs(x, cardsFirst) {
    const n = x.cards ? x.cards.slides.length : 0;
    const first = cardsFirst && x.cards ? "c" : x.report ? "r" : "c";
    const cls = (k) => (first === k ? "btn btn-primary is-main" : "btn btn-outline");
    const r = x.report ? `<a class="${cls("r")}" href="${esc(readURL(x.report))}" data-go="report" aria-label="리포트 읽기: ${esc(x.title)}">리포트 읽기</a>` : "";
    const c = x.cards ? `<button type="button" class="${cls("c")}" data-go="cards" aria-label="카드뉴스 보기 ${n}장: ${esc(x.title)}">카드뉴스 보기 <small>${n}장</small></button>` : "";
    return first === "c" ? c + r : r + c;
  }
  // 표지의 "이미지: AI 생성" 글은 잘려 나가므로 목록에 따로 적는다. 그림으로 만든 표지(33·34호)도 있어 "대부분"이라고 쓴다
  const AI_NOTE = "카드의 사진은 대부분 AI로 만든 이미지입니다";
  // "73%는", "(2025)는"처럼 기호 뒤에 붙은 말이 다음 줄로 떨어지지 않게 한다
  const line = (s) => esc(s).replace(/[%)\]’”」』℃][가-힣]{1,3}/g, '<span class="nb">$&</span>');
  const metaOf = (x) => `<p class="cd-meta"><time>${esc(x.date)}</time>${x.report && x.report.minutes ? ` · 읽는 시간 약 ${x.report.minutes}분` : ""}</p>`;
  const coverOf = (x) => (x.report && B.coverOf(x.report)) || (x.cards ? x.cards.slides[0] : "");
  // 7일이 지난 자료에는 "이번 주"를 쓰지 않는다
  const isNew = (x) => { const [y, m, d] = x.date.split(".").map(Number); return Date.now() - new Date(y, m - 1, d) <= 8 * 864e5; };
  function slideCard(x) {
    const deck = (x.cards && x.cards.summary) || (x.report && x.report.summary) || "";
    return `
      <li class="cd" data-id="${esc(x.id)}">
        <span class="cd-pic">${img(coverOf(x), true)}${x === WEEKLY[0] ? `<span class="cd-new">${isNew(x) ? "이번 주 새 자료" : "가장 최근 자료"}</span>` : ""}</span>
        <div class="cd-body">
          ${metaOf(x)}
          <h3>${line(x.title)}</h3>
          ${deck ? `<p class="cd-sum">${line(deck)}</p>` : ""}
          <div class="cd-act">${weeklyActs(x)}</div>
        </div>
      </li>`;
  }
  const isMap = (r) => !!r.page && !r.pdf;
  const indActs = (r) => {
    const label = isMap(r) ? "산업 지도 열기" : r.pdf ? "리포트 읽기" : "소개 보기";
    return `<a class="btn btn-primary is-main" data-go="industry" href="${esc(readURL(r))}" aria-label="${label}: ${esc(B.headTitle(r))}">${label}</a>`;
  };
  // 산업 그림: 차트는 넓은 화면의 산업 분석에서만 통째로 보이고(css .cd-chart), 글자를 읽을 수 없는 작은 자리에는 산업 이름을 쓴다
  // 무엇을 잰 차트인지(chart)는 그림 속 글자가 작아 페이지 글자로 적는다
  // 이름은 가운뎃점 뒤에서만 줄을 바꾼다
  const plate = (r) => esc(nameOf(r)).replace(/-/g, "-\u2060").replace(/·/g, "\u2060·\u200b");
  const indPic = (r, chart) => `<span class="cd-pic cd-ind${isMap(r) ? " is-map" : ""}"><b>${plate(r)}</b>${chart && B.coverOf(r) ? `<span class="cd-chart">${r.chart ? `<span class="cd-cap">${esc(r.chart)}</span>` : ""}${img(B.coverOf(r), false, r.chart ? `막대 차트: ${r.chart}` : "")}</span>` : ""}</span>`;
  const indMeta = (r) => `<p class="cd-meta"><span class="cd-kind">${isMap(r) ? "산업 지도" : "리포트"}</span> · <time>${esc(r.date)}</time></p>`;
  function listCard(a, { note, cardsFirst }) {
    const x = a.x, r = a.ind;
    return `
      <li class="cd" data-id="${esc(r ? r.week : x.id)}">
        ${r ? indPic(r) : `<span class="cd-pic">${img(coverOf(x))}</span>`}
        <div class="cd-body">
          <div class="cd-top">
            ${r ? indMeta(r) : metaOf(x)}
            <h3>${line(r ? B.headTitle(r) : x.title)}</h3>
            ${note ? `<p class="cd-note">${note}</p>` : ""}
          </div>
          <div class="cd-act">${r ? indActs(r) : weeklyActs(x, cardsFirst)}</div>
        </div>
      </li>`;
  }

  /* ---------- 가로로 넘기기: 주제 카드와 카드뉴스 창이 같이 쓴다 ---------- */
  const ICON = { prev: "M12.5 4.5 7 10l5.5 5.5", next: "M7.5 4.5 13 10l-5.5 5.5" };
  const svg = (d) => `<svg viewBox="0 0 20 20" aria-hidden="true"><path d="${d}"/></svg>`;
  const arrow = (dir, what) => (dir === "prev"
    ? `<button type="button" class="ar" data-dir="-1">${svg(ICON.prev)}이전<span class="sr-only"> ${what}</span></button>`
    : `<button type="button" class="ar" data-dir="1">다음<span class="sr-only"> ${what}</span>${svg(ICON.next)}</button>`);

  function strip(root, { onMove, unit = "" } = {}) {
    const track = $(".track", root), arrows = $$(".ar", root), pos = $(".pos", root), live = $(".live", root);
    const items = () => [...track.children];
    const pad = () => parseFloat(getComputedStyle(track).paddingLeft);
    const left = (el) => el.offsetLeft - pad();
    let said = 0;

    function update() {
      const xs = items(), m = track.scrollWidth - track.clientWidth, x = track.scrollLeft;
      if (!xs.length || !track.clientWidth) return;
      root.classList.toggle("fits", m <= 2);
      arrows.forEach((b) => {
        const end = Number(b.dataset.dir) < 0 ? x <= 2 : x >= m - 2;
        // disabled 를 쓰면 끝에 닿는 순간 초점이 사라지므로 aria-disabled 로 둔다
        b.setAttribute("aria-disabled", String(end));
      });
      const seen = xs.map((el, i) => [el, i]).filter(([el]) => {
        const a = el.offsetLeft - x, w = el.offsetWidth;
        return a >= -4 && a + w <= track.clientWidth + 4;
      }).map(([, i]) => i);
      const near = xs.reduce((best, el, i) => (Math.abs(left(el) - x) < Math.abs(left(xs[best]) - x) ? i : best), 0);
      const a = seen.length ? seen[0] : near, b = seen.length ? seen[seen.length - 1] : near;
      // Tab 은 지금 보이는 카드의 단추만 거친 뒤 이전·다음 단추로 간다. 숨은 카드도 화면 낭독기와 찾기에는 남는다
      xs.forEach((el, i) => $$("[data-go]", el).forEach((g) => { g.tabIndex = i >= a && i <= b ? 0 : -1; }));
      const text = (a === b ? a + 1 : `${a + 1}-${b + 1}`) + ` / ${xs.length}${unit}`;
      if (pos) pos.textContent = text;
      if (live) { clearTimeout(said); said = setTimeout(() => { live.textContent = text; }, 500); }
      if (onMove) onMove(a, xs.length);
    }
    const pitch = () => { const xs = items(); return xs.length > 1 ? xs[1].offsetLeft - xs[0].offsetLeft : track.clientWidth; };
    arrows.forEach((b) => b.addEventListener("click", (e) => {
      if (b.getAttribute("aria-disabled") === "true") return;
      const step = Math.max(1, Math.floor((track.clientWidth - 2 * pad() + 26) / pitch()));
      // 키보드로 누르면(detail 0) 움직임 없이 바로 옮긴다
      track.scrollBy({ left: Number(b.dataset.dir) * step * pitch(), behavior: e.detail ? glide() : "instant" });
    }));
    // 줄 안에 초점이 있을 때만 좌우 화살표로 옆 자료의 같은 단추로 옮긴다
    track.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (e.target === track) { track.scrollBy({ left: d * pitch(), behavior: "instant" }); return; }
      const li = e.target.closest("li"), to = li && (d > 0 ? li.nextElementSibling : li.previousElementSibling);
      if (to) ($(`[data-go="${e.target.dataset.go}"]`, to) || $("[data-go]", to)).focus();
    });
    // 초점이 간 자료는 줄 안에서 다 보이게 한다
    track.addEventListener("focusin", (e) => {
      const li = e.target.closest("li");
      if (!li || !e.target.matches(":focus-visible")) return;
      const a = li.offsetLeft - track.scrollLeft;
      if (a < 0 || a + li.offsetWidth > track.clientWidth) track.scrollTo({ left: left(li), behavior: "instant" });
    });
    let raf = 0;
    track.addEventListener("scroll", () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); saveSoon(); }); }, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(track);
    update();
    return { track, update, show: (el) => { track.scrollTo({ left: left(el), behavior: "instant" }); update(); } };
  }

  // 고르는 단추 묶음(주제, 산업). Tab 한 번에 들어가고 화살표 키로 옮긴다
  // 넓은 화면에서는 산업 8개, 주제 9개까지 한 줄(.one), 그보다 많으면 똑같이 나눈 두 줄(--cols)
  function tiles(box, list, { label, panel, onPick }) {
    const n = list.length;
    box.innerHTML = `<div class="tiles${n && n <= (list[0].items ? 9 : 8) ? " one" : ""}" style="--cols:${Math.ceil(n / 2)}" role="tablist" aria-label="${label}">${list.map((t, i) =>
      `<button type="button" class="tile" role="tab" id="${panel}-${i}" aria-controls="${panel}" data-id="${esc(t.id)}">${esc(t.name)}${t.items ? `<span class="n">${t.items.length}편</span>` : ""}</button>`).join("")}</div>`;
    const bar = box.firstElementChild;
    bar.addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) onPick(b.dataset.id); });
    bar.addEventListener("keydown", (e) => {
      const i = $$("button", bar).findIndex((b) => b.tabIndex === 0);
      const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      onPick(list[to].id);
      bar.children[to].focus();
    });
    return (id) => $$("button", bar).forEach((b) => {
      const on = b.dataset.id === id;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) $("#" + panel).setAttribute("aria-labelledby", b.id);
    });
  }

  /* ---------- 1. 리포트·카드뉴스: 주제 하나를 골라 넘겨 본다 ---------- */
  let topicId = "", cards = null, markTopic;
  function renderWeekly() {
    const p = $("#topicPanel");
    if (!WEEKLY.length) { p.innerHTML = `<p class="wrap bs-loading">첫 리포트를 준비하고 있습니다</p>`; return; }
    p.setAttribute("role", "tabpanel");
    markTopic = tiles($("#topicTiles"), TILES, { label: "주제 고르기", panel: "topicPanel", onPick: (id) => { drawTopic(id); here(); } });
    p.addEventListener("click", (e) => { if (e.target.closest(".to-list")) openAll({ topic: topicId }); });
    drawTopic("");
  }
  function drawTopic(id) {
    const t = tileOf(id), n = t.items.length;
    topicId = t.id;
    markTopic(t.id);
    const p = $("#topicPanel");
    p.classList.remove("fits");
    p.innerHTML = `
      <ul class="track cards" role="list">${t.items.map(slideCard).join("")}</ul>
      <div class="wrap pager">
        ${arrow("prev", "자료")}<span class="pos" aria-hidden="true"></span>${arrow("next", "자료")}<span class="sr-only live" role="status"></span>
        ${n > 3 ? `<button type="button" class="btn btn-outline to-list">${n}편 목록으로 보기</button>` : ""}
      </div>
      <p class="wrap cd-ai">${AI_NOTE}</p>`;
    loadNear(p);
    cards = strip(p, { unit: "편" });
  }

  /* ---------- 2. 산업 분석: 산업을 고르면 리포트와 지도가 함께 ---------- */
  let industryId = GROUPS.length ? GROUPS[0].id : "", markIndustry;
  const indCard = (r) => (!r ? "" : `
      <article class="cd" data-id="${esc(r.week)}">
        ${indPic(r, true)}
        <div class="cd-body">
          <div class="cd-top">${indMeta(r)}<h3>${line(B.headTitle(r))}</h3></div>
          <p class="cd-sum">${line(r.summary)}</p>
          <div class="cd-act">${indActs(r)}</div>
        </div>
      </article>`);
  function drawIndustry(id) {
    const g = GROUPS.find((x) => x.id === id) || GROUPS[0];
    industryId = g.id;
    markIndustry(g.id);
    const notes = [["리포트", g.report], ["산업 지도", g.map]].filter(([, r]) => r && r.notice);
    $("#indPanel").innerHTML = `
      <div class="ind-pair${g.report && g.map ? "" : " one"}">${indCard(g.report)}${indCard(g.map)}</div>
      <div class="bs-notice"><p><strong>투자 권유나 종목 추천이 아닙니다.</strong> 산업의 구조와 참여자를 공시와 공개 통계로 정리한 자료입니다</p>
      ${notes.length ? `<details><summary>유의 사항 전문 보기</summary>${notes.map(([k, r]) => `<p><b>${k}</b> ${esc(r.notice)}</p>`).join("")}</details>` : ""}</div>`;
  }
  function renderIndustry() {
    const el = $("#industryBody");
    if (!GROUPS.length) { el.innerHTML = `<p class="bs-loading">첫 산업 분석을 준비하고 있습니다</p>`; return; }
    el.innerHTML = `<div id="indTiles"></div><div id="indPanel" role="tabpanel"></div>`;
    markIndustry = tiles($("#indTiles"), GROUPS, { label: "산업 고르기", panel: "indPanel", onPick: (id) => { drawIndustry(id); here(); } });
    drawIndustry(industryId);
  }

  /* ---------- 3. 전체 목록과 검색 ---------- */
  const PAGE = 12;
  const KINDS = [["", "전체"], ["report", "리포트"], ["cardnews", "카드뉴스"], ["industry", "산업 분석"]];
  const norm = (s) => String(s || "").normalize("NFC").toLowerCase();
  const tight = (s) => norm(s).replace(/\s+/g, "");
  const ALL = [
    ...WEEKLY.map((x) => ({
      x, date: x.date, title: x.title, topics: x.topics,
      tags: listOf(x.report && x.report.tags).concat(TOPICS.filter((t) => x.topics.includes(t.id)).map((t) => t.name)),
      sum: [x.report && x.report.summary, x.cards && x.cards.summary].filter(Boolean),
    })),
    ...INDUSTRY.map((r) => ({ ind: r, date: r.date, title: r.title, topics: [], tags: listOf(r.tags).concat(r.tab || []), sum: [r.summary] })),
  ].map((a) => ({ ...a, hay: tight([a.title, ...a.tags].join(" ")), deep: tight(a.sum.join(" ")) }))
    .sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));

  // 다 치지 않은 글자(예: "선ㅁ")는 빼고 찾는다
  const wordsOf = (q) => norm(q).split(/\s+/).map((w) => w.replace(/[ㄱ-ㅣ]+$/, "")).filter(Boolean);
  function find({ kind, topic, q }) {
    const words = wordsOf(q);
    return ALL.filter((a) =>
      (kind === "industry" ? a.ind : kind === "report" ? a.x && a.x.report : kind === "cardnews" ? a.x && a.x.cards : true) &&
      (!topic || a.topics.includes(topic)) &&
      words.every((w) => a.hay.includes(w) || a.deep.includes(w)));
  }
  // 제목이 아니라 키워드나 요약에서 찾았으면 그 부분을 보여 준다
  function noteOf(a, words) {
    const w = words.find((k) => !tight(a.title).includes(k));
    if (!w) return "";
    const src = a.tags.find((t) => norm(t).includes(w)) || a.sum.find((s) => norm(s).includes(w));
    if (!src) return "";
    const i = norm(src).indexOf(w), from = Math.max(0, i - 14);
    return (a.tags.includes(src) ? "키워드 " : "") + (from ? "..." : "") + esc(src.slice(from, i)) + `<mark>${esc(src.slice(i, i + w.length))}</mark>` + esc(src.slice(i + w.length, i + w.length + 26)) + (i + w.length + 26 < src.length ? "..." : "");
  }

  let view = "weekly", filter = { kind: "", topic: "", q: "" }, shown = PAGE;
  const input = $("#q"), bar = $("#bar"), hero = $("#hero"), root = document.documentElement;
  const boxes = { weekly: $("#v-weekly"), industry: $("#v-industry"), all: $("#v-all") }, all = boxes.all;

  function buildAll() {
    all.innerHTML = `<div class="wrap">
      <div class="all-tools">
        <div class="all-kinds" role="group" aria-label="자료 종류">${KINDS.map(([k, n]) => `<button type="button" data-kind="${k}">${n}</button>`).join("")}</div>
        <label class="all-topic">주제 <span><select id="topicPick"><option value="">모든 주제</option>${TILES.slice(1).map((t) => `<option value="${esc(t.id)}">${esc(t.name)} ${t.items.length}편</option>`).join("")}</select></span></label>
      </div>
      <div class="all-head"><h2 id="h-all" tabindex="-1"></h2><button type="button" class="btn btn-outline" data-clear>조건 지우기</button></div>
      <p class="all-note" hidden>산업 분석은 투자 권유나 종목 추천이 아닙니다</p>
      <p class="sr-only" role="status" id="allStatus"></p>
      <ul class="all-grid" role="list"></ul>
      <p class="cd-ai" hidden>${AI_NOTE}</p>
      <div class="all-none" hidden><p>다른 낱말로 찾거나 조건을 지우고 전체 목록을 볼 수 있습니다</p><button type="button" class="btn btn-primary" data-clear>전체 목록 보기</button></div>
      <p class="all-more"><button type="button" class="btn btn-outline"></button></p>
    </div>`;
    $$(".all-kinds button", all).forEach((b) => b.addEventListener("click", () => {
      filter.kind = b.dataset.kind;
      if (filter.kind === "industry") filter.topic = ""; // 산업 분석에는 주제가 없다
      refilter();
    }));
    $("#topicPick").addEventListener("change", (e) => {
      filter.topic = e.target.value;
      if (filter.topic && filter.kind === "industry") filter.kind = "";
      refilter();
    });
    $$("[data-clear]", all).forEach((b) => b.addEventListener("click", () => {
      filter = { kind: "", topic: "", q: "" };
      input.value = "";
      refilter();
      $("#h-all").focus({ preventScroll: true });
    }));
    $(".all-more button", all).addEventListener("click", () => {
      const from = shown;
      shown += PAGE;
      drawAll(from);
      save();
      const next = $$(".all-grid .cd", all)[from];
      if (next) $(".is-main", next).focus({ preventScroll: true });
    });
  }
  function drawAll(from) {
    const got = find(filter), words = wordsOf(filter.q), grid = $(".all-grid", all);
    const html = got.slice(from || 0, shown).map((a) => listCard(a, { note: words.length ? noteOf(a, words) : "", cardsFirst: filter.kind === "cardnews" })).join("");
    if (from) grid.insertAdjacentHTML("beforeend", html);
    else grid.innerHTML = html;
    const rest = got.length - shown;
    $(".all-more", all).hidden = rest <= 0;
    $(".all-more button", all).textContent = `${Math.min(PAGE, rest)}건 더 보기`;
    const t = TOPIC_LIST.find((k) => k.id === filter.topic), k = KINDS.find(([id]) => id === filter.kind);
    const q = filter.q.trim();
    const label = [t && t.name, filter.kind && k[1]].filter(Boolean).join(", ");
    const head = got.length
      ? (q ? `‘${q}’ 검색 결과 ${got.length}건${label ? ` (${label})` : ""}` : `${label || "전체 최신순"} ${got.length}건`)
      : `${[label, q && `‘${q}’`].filter(Boolean).join(", ")}에 맞는 자료가 없습니다`;
    $("#h-all").textContent = head;
    $$("[data-clear]", all)[0].hidden = !(label || q) || !got.length;
    $(".all-none", all).hidden = got.length > 0;
    $(".all-note", all).hidden = !got.some((a) => a.ind);
    $(".cd-ai", all).hidden = !got.slice(0, shown).some((a) => a.x);
    $$(".all-kinds button", all).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === filter.kind)));
    $("#topicPick").value = filter.topic;
    clearTimeout(drawAll.t);
    drawAll.t = setTimeout(() => { $("#allStatus").textContent = head; }, 500);
  }

  /* ---------- 화면 바꾸기 ---------- */
  const TITLE = document.title, NAMES = { industry: "산업 분석", all: "전체 목록" };
  function show(v) {
    view = v;
    document.title = NAMES[v] ? `${NAMES[v]} | ${TITLE}` : TITLE;
    Object.entries(boxes).forEach(([k, el]) => { el.hidden = k !== v; });
    $$(".bs-tabs a").forEach((a) => (a.dataset.view === v ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current")));
    if (v === "all") drawAll();
    if (v === "weekly" && cards) cards.update();
    watchAsk();
  }
  // 산업 분석을 보는 동안에는 상단 "질문" 단추를 숨긴다. 전체 목록에서는 종류로 산업 분석을 골랐을 때 숨긴다
  let askOff = false;
  function watchAsk() {
    const off = view === "industry" || (view === "all" && filter.kind === "industry");
    if (off === askOff) return;
    if (off) closeAsk();
    askOff = off;
    B.hideChat(off);
  }
  // 열린 대화창은 먼저 닫는다. 초점이 대화창이나 단추에 있었으면 지금 보는 화면의 제목으로 옮긴다
  function closeAsk() {
    const ask = $("header .ask-btn"), at = document.activeElement;
    if (!ask) return;
    if (ask.getAttribute("aria-expanded") === "true") ask.click();
    if (at === ask || (at && at.matches("[data-bilab-chat]"))) focusHead();
    else if (at && at !== document.activeElement) { if (at === document.body) ask.blur(); else at.focus({ preventScroll: true }); }
  }
  const focusHead = () => { const h = $("h2", boxes[view]); h.tabIndex = -1; h.focus({ preventScroll: true }); };

  /* ---------- 따라오는 줄 ---------- */
  const narrow = matchMedia("(max-width:900px)");
  const headH = () => (narrow.matches ? 0 : 74); // 따라오는 동안 남는 사이트 상단 줄의 높이
  const heroEnd = () => hero.offsetTop + hero.offsetHeight;
  function dock() { root.classList.toggle("bs-dock", scrollY > Math.max(8, heroEnd() - 110)); }
  function measureBar() {
    const h = bar.offsetHeight;
    // 글자를 크게 키워 줄이 화면의 3분의 1을 넘으면 따라오지 않게 하고 원래 자리에 둔다
    const tall = h + headH() > innerHeight * 0.34;
    bar.classList.toggle("tall", tall);
    root.style.setProperty("--barh", (tall ? 0 : h) + "px");
    dock();
  }
  const jump = (y) => scrollTo({ top: y, behavior: "instant" });
  // 화면을 바꾸면 이동 줄 바로 아래부터 보인다. 좁은 화면의 산업 분석과 전체 목록은 늘 그 자리에서 시작해 내용이 더 보이게 한다
  function toBar() {
    const y = heroEnd() - headH();
    if (scrollY > y || (narrow.matches && view !== "weekly")) jump(y);
    dock();
  }

  /* ---------- 주소와 위치 ---------- */
  // 주소: 처음 화면은 ?topic=, 산업 분석은 ?ind=#industry, 전체 목록은 ?view=all&kind=&topic=&q=
  // 예전 주소 #cardnews, #industry, ?topic=, ?cn= 도 받는다
  function urlOf(v) {
    const p = new URLSearchParams();
    if (v === "all") {
      p.set("view", "all");
      ["kind", "topic", "q"].forEach((k) => { const s = String(filter[k] || "").trim(); if (s) p.set(k, s); });
    } else if (v === "weekly" && topicId) p.set("topic", topicId);
    else if (v === "industry" && GROUPS.length && industryId !== GROUPS[0].id) p.set("ind", industryId);
    return location.pathname + (String(p) ? "?" + p : "") + (v === "industry" ? "#industry" : "");
  }
  const put = (how, state, url) => { try { history[how](state, "", url); } catch (e) { /* 막혀 있으면 위치만 잊는다 */ } };
  let ready = false, lastItem = "", byKey = false;
  function snapshot() {
    return { bs: 1, y: Math.round(typeY === null ? scrollY : typeY), topic: topicId, x: cards && cards.track.clientWidth ? Math.round(cards.track.scrollLeft) : keptX, ind: industryId, shown, item: lastItem, byKey };
  }
  let typeY = null; // 검색칸에 첫 글자를 치면 브라우저가 화면을 올린다. 그 전의 위치
  let keptX = 0; // 다른 화면에 있는 동안 잴 수 없는 줄 위치
  function save() {
    if (!ready) return;
    const s = snapshot();
    keptX = s.x;
    if (dialog && dialog.open) { s.cn = vItem.id; s.slide = vAt; } // 카드뉴스 창과 보던 장도 함께 기억한다
    put("replaceState", { ...history.state, ...s });
  }
  let timer = 0;
  function saveSoon() { clearTimeout(timer); timer = setTimeout(save, 250); }
  // 고른 주제나 산업을 주소에 적는다
  function here() { put("replaceState", history.state, urlOf(view)); save(); }

  function placeCards(x) { keptX = x || 0; if (cards) { cards.track.scrollTo({ left: keptX, behavior: "instant" }); cards.update(); } }
  function restore(s) {
    if (s.ind && GROUPS.length) drawIndustry(s.ind);
    if (WEEKLY.length) { if ((s.topic || "") !== topicId) drawTopic(s.topic || ""); placeCards(s.x); }
    jump(s.y || 0);
    dock();
    if (s.item && s.byKey) {
      const el = $(`[data-id="${CSS.escape(s.item)}"] [data-go]`, boxes[view]);
      if (el) el.focus({ preventScroll: true });
    }
  }

  function open(v, { keepFocus, byKeyboard } = {}) {
    save();
    typeY = null;
    show(v);
    put("pushState", {}, urlOf(v));
    if (v === "weekly") placeCards(keptX);
    toBar();
    if (byKeyboard) focusHead();
    else if (!keepFocus && v === "all") $("#h-all").focus({ preventScroll: true });
    save();
  }
  function openAll(f, opt) {
    save();
    filter = { kind: "", topic: "", q: "", ...f };
    if (!filter.q) input.value = "";
    shown = PAGE;
    open("all", opt);
  }
  function refilter() {
    shown = PAGE;
    drawAll();
    watchAsk();
    put("replaceState", history.state, urlOf("all"));
    save();
  }

  // 깨진 주소(#%E0%A4%A)는 # 이 없는 것으로 본다
  function hashId() {
    try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; }
  }
  // 주소를 읽어 화면을 정한다. first: 페이지를 새로 열었을 때
  function route(first) {
    const p = new URLSearchParams(location.search), hash = hashId();
    const cn = p.get("cn"), topic = TILES.some((t) => t.id && t.id === p.get("topic")) ? p.get("topic") : "";
    const item = cn && WEEKLY.find((x) => x.id === cn && x.cards);
    if (p.get("view") === "all" || (hash === "cardnews" && !item)) {
      const kind = p.get("kind") || (hash === "cardnews" ? "cardnews" : "");
      filter = { kind: KINDS.some(([k]) => k === kind) ? kind : "", topic, q: p.get("q") || "" };
      input.value = filter.q;
      if (history.state && history.state.shown) shown = history.state.shown;
      show("all");
    } else {
      input.value = "";
      const ind = p.get("ind");
      if (GROUPS.some((g) => g.id === ind) && ind !== industryId) drawIndustry(ind);
      if (hash !== "industry" && WEEKLY.length && topic !== topicId) drawTopic(topic);
      show(hash === "industry" ? "industry" : "weekly");
    }
    if (!first) return;

    const s = history.state && history.state.bs ? history.state : takeReturn(hash);
    if (s) {
      if (s.url && s.url !== location.pathname + location.search + location.hash) {
        put("replaceState", {}, s.url);
        shown = s.shown || PAGE;
        route(false);
      }
      restore(s);
      if (s.cn) { const x = WEEKLY.find((w) => w.id === s.cn); if (x) openViewer(x, null, s.slide || 0, true); }
      return;
    }
    if (item) {
      if (topic && !item.topics.includes(topic)) drawTopic("");
      const li = $(`[data-id="${CSS.escape(item.id)}"]`, cards.track);
      if (li) cards.show(li);
      openViewer(item, li && $('[data-go="cards"]', li), 0, true);
    } else if (view !== "weekly") toBar();
  }

  // 리포트를 읽고 "목록" 링크로 돌아오면(새로 연 주소) 떠날 때의 화면으로 되돌린다. 한 번만 쓴다
  const RETURN = "bluespot-return";
  function leave(kind) {
    save();
    try {
      sessionStorage.setItem(RETURN, JSON.stringify({ ...snapshot(), url: location.pathname + location.search + location.hash, kind, at: Date.now() }));
    } catch (e) { /* 저장이 막혀 있으면 주제만 찾아간다 */ }
  }
  function takeReturn(hash) {
    try {
      const s = JSON.parse(sessionStorage.getItem(RETURN) || "null");
      sessionStorage.removeItem(RETURN);
      // 첫 화면이나 메뉴로 다시 들어온 때는 맨 위에서 시작한다
      if (!/\/(report|report-view)\.html|\/industry\//.test(document.referrer)) return null;
      if (!s || Date.now() - s.at > 2 * 36e5) return null;
      const p = new URLSearchParams(location.search);
      if (p.get("cn") || p.get("view")) return null;
      return (s.kind === "industry") === (hash === "industry") && (!hash || hash === "industry" || hash === "report") ? s : null;
    } catch (e) { return null; }
  }

  /* ---------- 카드뉴스 크게 보기 ---------- */
  let dialog, vStrip, vItem, vOpener, vPushed = false, vAt = 0;
  function openViewer(x, opener, at, noPush) {
    const c = x.cards;
    vItem = x; vOpener = opener; vAt = at || 0;
    if (!dialog) {
      dialog = document.createElement("dialog");
      dialog.className = "vw";
      dialog.setAttribute("aria-labelledby", "vwTitle");
      document.body.appendChild(dialog);
      dialog.addEventListener("cancel", (e) => { e.preventDefault(); closeViewer(); });
      dialog.addEventListener("click", (e) => { if (e.target === dialog || e.target.closest(".vw-close")) closeViewer(); });
      dialog.addEventListener("keydown", (e) => {
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (!d || e.defaultPrevented) return;
        e.preventDefault();
        vStrip.track.scrollBy({ left: d * vStrip.track.clientWidth, behavior: "instant" });
      });
    }
    const n = c.slides.length;
    dialog.innerHTML = `
      <div class="vw-head"><b id="vwTitle">${esc(c.title)}</b><button type="button" class="vw-close">${svg("M5 5l10 10M15 5 5 15")}닫기</button></div>
      <div class="track" tabindex="0" role="group" aria-label="카드뉴스 ${n}장. 좌우 화살표로 넘깁니다">${c.slides.map((s, i) =>
        `<figure class="sl"><img src="${esc(s)}" alt="${esc((c.alts || [])[i] || `${c.title} ${i + 1}장`)}" width="800" height="1000" decoding="async" ${Math.abs(i - vAt) > 1 ? 'loading="lazy"' : ""}></figure>`).join("")}</div>
      <div class="vw-ctl">${arrow("prev", "장")}<span class="pos" aria-live="polite"></span>${arrow("next", "장")}</div>
      ${x.report ? `<a class="btn btn-primary vw-report" data-go="report" href="${esc(readURL(x.report))}">이 주제의 리포트 읽기</a>` : ""}`;
    if (!noPush) { save(); put("pushState", { ...history.state, cn: x.id }); }
    vPushed = !noPush && !!(history.state && history.state.cn);
    dialog.showModal();
    root.classList.add("nav-open");
    vStrip = strip(dialog, { unit: "장", onMove: (i) => { if (i !== vAt) { vAt = i; save(); } } }); // 장이 바뀔 때마다 바로 기억한다
    vStrip.track.scrollTo({ left: (at || 0) * vStrip.track.clientWidth, behavior: "instant" });
    vStrip.update();
    vStrip.track.focus({ preventScroll: true });
  }
  function hideViewer() {
    if (!dialog || !dialog.open) return;
    clearTimeout(timer);
    dialog.close();
    root.classList.remove("nav-open");
    if (vOpener && vOpener.isConnected) vOpener.focus({ preventScroll: true });
  }
  function closeViewer() {
    if (vPushed) { history.back(); return; } // 뒤로 가기와 같은 길. popstate 에서 닫는다
    hideViewer();
    const s = { ...history.state };
    delete s.cn; delete s.slide;
    put("replaceState", s, urlOf(view)); // ?cn= 을 지워 새로 고쳐도 다시 열리지 않게 한다
    save();
  }

  /* ---------- 시작 ---------- */
  function start() {
    if (typeof REPORT_DATA === "undefined" || !B.esc) {
      $$(".bs-loading").forEach((p) => (p.textContent = "자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요"));
      bar.hidden = true; // 찾을 자료가 없다
      return;
    }
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    $('[data-n="weekly"]').textContent = WEEKLY.length + "편";
    $('[data-n="industry"]').textContent = INDUSTRY.length + "건";
    $('[data-n="all"]').textContent = ALL.length + "건";
    renderWeekly();
    renderIndustry();
    buildAll();

    // 카드 안의 단추. 떠날 때 주제를 기억해 두면 상세 페이지의 "목록" 링크가 그 주제로 돌아온다
    document.addEventListener("click", (e) => {
      const go = e.target.closest("[data-go]");
      if (!go) return;
      const box = go.closest("[data-id]");
      byKey = e.detail === 0;
      if (box) lastItem = box.dataset.id;
      if (go.dataset.go === "cards") {
        const x = WEEKLY.find((w) => w.id === lastItem);
        if (x) openViewer(x, go, 0);
        return;
      }
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      B.rememberTopic(view === "all" ? filter.topic : view === "weekly" ? topicId : "");
      leave(go.dataset.go);
    });

    $$(".bs-tabs a").forEach((a) => a.addEventListener("click", (e) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
      e.preventDefault();
      const v = a.dataset.view, k = e.detail === 0;
      if (v === "all") { if (view !== "all" || filter.kind || filter.topic || filter.q) openAll({}, { keepFocus: true, byKeyboard: k }); else toBar(); return; }
      input.value = "";
      if (view === v) toBar(); else open(v, { byKeyboard: k });
    }));

    let typing = 0;
    const apply = () => {
      clearTimeout(typing);
      const q = input.value;
      if (view !== "all") { if (q.trim()) openAll({ q }, { keepFocus: true }); else typeY = null; return; }
      if (q === filter.q) return;
      filter.q = q;
      refilter();
      toBar();
    };
    input.addEventListener("beforeinput", () => { if (view !== "all" && !input.value) typeY = scrollY; });
    input.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(apply, 180); });
    $("#find").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!input.value.trim()) { input.focus(); return; }
      apply();
      $("#h-all").focus({ preventScroll: true }); // 휴대폰 자판을 내리고 결과 제목으로 간다
    });

    // 이 페이지가 보이면 지난번에 고른 주제는 잊는다. 리포트로 갈 때 다시 적는다(뒤로 가기로 되살아난 때도)
    addEventListener("pageshow", () => B.rememberTopic(""));

    measureBar();
    if ("ResizeObserver" in window) new ResizeObserver(measureBar).observe(bar);
    addEventListener("resize", measureBar);
    route(true);
    ready = true;
    save();
    addEventListener("scroll", () => { dock(); saveSoon(); }, { passive: true });
    addEventListener("pagehide", save);
    addEventListener("popstate", (e) => {
      const s = e.state || {};
      clearTimeout(timer);
      if (dialog && dialog.open && !s.cn) { hideViewer(); return; }
      if (s.cn && !(dialog && dialog.open)) {
        const x = WEEKLY.find((w) => w.id === s.cn);
        if (x) { openViewer(x, null, s.slide || 0, true); vPushed = true; }
        return;
      }
      route(false);
      if (s.bs) restore(s);
      else toBar();
    });
  }
  // js/components.js 가 머리와 바닥 부분을 그린 다음에 시작한다(bluespot.html 에서 앞에 적는다).
  // 먼저 시작하면 페이지가 아직 짧아서 아래쪽 위치로 되돌리지 못한다
  document.addEventListener("DOMContentLoaded", start);
})();
