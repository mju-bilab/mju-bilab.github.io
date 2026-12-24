/* Blue Spot 목록 페이지(bluespot.html): 이번 주 자료, 주제별 줄, 산업 분석, 전체 보기와 검색, 카드뉴스 창.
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
  const ROWS = TOPIC_LIST.map((t) => ({ ...t, items: WEEKLY.filter((x) => x.topics.includes(t.id)) })).filter((t) => t.items.length);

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

  /* ---------- 카드 한 장 ---------- */
  // 목록에는 줄인 표지를 쓴다: files/reports/2026-W44.jpg → files/reports/thumb/2026-W44.webp (tools/cover-thumbs.py).
  // 줄인 표지가 없으면 원본을, 원본도 없으면 바탕색을 보여 준다
  const thumbOf = (src) => (/^files\/.+\.(jpe?g|png|webp)$/i.test(src) ? src.replace(/([^/]+)\.\w+$/, "thumb/$1.webp") : src);
  const FALLBACK = "if(this.dataset.full){this.src=this.dataset.full;delete this.dataset.full}else this.remove()";
  // when: "now" 바로, "near" 화면이나 줄에서 가까워지면(아래 loader), 없으면 브라우저의 늦게 불러오기
  const img = (full, { when = "", large = false } = {}) => {
    if (!full) return "";
    const src = large ? full : thumbOf(full);
    return `<img ${when === "near" ? "data-src" : "src"}="${esc(src)}"${src === full ? "" : ` data-full="${esc(full)}"`} alt="" ${when === "now" ? 'fetchpriority="high"' : when ? "" : 'loading="lazy"'} decoding="async" onerror="${FALLBACK}">`;
  };
  const firstSlide = (x) => (x.cards ? x.cards.slides[0] : "");
  // loading="lazy" 만으로는 가로로 숨은 표지까지 처음에 모두 받아서, 줄 안의 그림은 직접 고른다
  const load = (el) => { el.src = el.dataset.src; el.removeAttribute("data-src"); };
  const loader = "IntersectionObserver" in window
    ? new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { loader.unobserve(e.target); load(e.target); } }),
        { rootMargin: "300px 0px", scrollMargin: "0px 400px" })
    : null;
  const loadNear = (root) => $$("img[data-src]", root).forEach((el) => (loader ? loader.observe(el) : load(el)));
  const deckOf = (x) => (x.cards && x.cards.summary) || (x.report && x.report.summary) || "";

  // 리포트 링크(첫 단추)의 누르는 자리를 표지와 제목까지 넓힌다. 카드뉴스 단추는 그 위에 따로 놓인다
  function weeklyCard(x, { h = "h4", cardsFirst = false, note = "", when = "" } = {}) {
    const n = x.cards ? x.cards.slides.length : 0;
    const first = cardsFirst && x.cards ? "c" : x.report ? "r" : "c";
    const r = x.report
      ? `<a class="it-btn${first === "r" ? " is-main" : ""}" href="${esc(B.detailURL(x.report))}" data-go="report" aria-label="리포트: ${esc(x.title)}">리포트</a>` : "";
    const c = x.cards
      ? `<button type="button" class="it-btn${first === "c" ? " is-main" : ""}" data-go="cards" aria-label="카드뉴스 ${n}장: ${esc(x.title)}">카드뉴스 ${n}장</button>` : "";
    return `
      <li class="it" data-id="${esc(x.id)}">
        <span class="it-cover">${img((first === "r" && B.coverOf(x.report)) || firstSlide(x) || B.coverOf(x.report), { when })}</span>
        <div class="it-body">
          <time>${esc(x.date)}</time>
          <${h} title="${esc(x.title)}">${esc(x.title)}</${h}>
          ${note ? `<p class="it-note">${note}</p>` : ""}
          <div class="it-act">${first === "c" ? c + r : r + c}</div>
        </div>
      </li>`;
  }
  function industryCard(r, { h = "h3", note = "" } = {}) {
    const label = r.page && !r.pdf ? "산업 지도" : "보고서";
    return `
      <li class="it" data-id="${esc(r.week)}">
        <span class="it-cover">${img(B.coverOf(r))}</span>
        <div class="it-body">
          <time>${esc(r.date)}</time>
          ${B.kickerHTML(r)}
          <${h} title="${esc(B.headTitle(r))}">${esc(B.headTitle(r))}</${h}>
          ${note ? `<p class="it-note">${note}</p>` : ""}
          <div class="it-act"><a class="it-btn is-main" href="${esc(B.detailURL(r))}" data-go="industry" aria-label="${label}: ${esc(B.headTitle(r))}">${label}</a></div>
        </div>
      </li>`;
  }

  /* ---------- 가로로 넘기는 줄: 주제별 줄과 이번 주 카드뉴스가 같이 쓴다 ---------- */
  const ICON = { prev: "M12.5 4.5 7 10l5.5 5.5", next: "M7.5 4.5 13 10l-5.5 5.5" };
  const arrow = (dir, label) =>
    `<button type="button" class="ar" data-dir="${dir === "prev" ? -1 : 1}" aria-label="${esc(label)}"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICON[dir]}"/></svg></button>`;

  function strip(root, { onMove, count } = {}) {
    const track = $(".track", root), arrows = $$(".ar", root), pos = $(".row-nav .pos", root) || $(".pos", root);
    const items = () => [...track.children];
    const left = (el) => el.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft);
    const max = () => track.scrollWidth - track.clientWidth;

    function update() {
      const xs = items(), m = max(), x = track.scrollLeft;
      const fits = m <= 2;
      root.classList.toggle("fits", fits);
      arrows.forEach((b) => {
        const end = Number(b.dataset.dir) < 0 ? x <= 2 : x >= m - 2;
        // disabled 를 쓰면 끝에 닿는 순간 초점이 사라지므로 aria-disabled 로 둔다
        b.setAttribute("aria-disabled", String(end));
      });
      const full = xs.map((el, i) => [el, i]).filter(([el]) => {
        const a = el.offsetLeft - x, w = el.offsetWidth;
        return a >= -4 && a + w <= track.clientWidth + 4;
      }).map(([, i]) => i);
      const near = xs.reduce((best, el, i) => (Math.abs(left(el) - x) < Math.abs(left(xs[best]) - x) ? i : best), 0);
      const a = full.length ? full[0] : near, b = full.length ? full[full.length - 1] : near;
      if (pos) pos.textContent = (a === b ? a + 1 : `${a + 1}-${b + 1}`) + ` / ${xs.length}`;
      if (onMove) onMove(a, xs.length);
    }
    arrows.forEach((b) => b.addEventListener("click", (e) => {
      if (b.getAttribute("aria-disabled") === "true") return;
      const xs = items(), dir = Number(b.dataset.dir);
      const pitch = xs.length > 1 ? xs[1].offsetLeft - xs[0].offsetLeft : track.clientWidth;
      const step = Math.max(1, Math.floor((track.clientWidth - left(xs[0]) - parseFloat(getComputedStyle(track).paddingLeft)) / pitch));
      // 키보드로 누르면(detail 0) 움직임 없이 바로 옮긴다
      track.scrollBy({ left: dir * step * pitch, behavior: e.detail ? glide() : "instant" });
    }));
    // 줄 안에 초점이 있을 때만 좌우 화살표로 옆 자료의 같은 단추로 옮긴다
    track.addEventListener("keydown", (e) => {
      const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
      if (!d || e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      if (e.target === track) {
        const xs = items();
        track.scrollBy({ left: d * (xs.length > 1 ? xs[1].offsetLeft - xs[0].offsetLeft : track.clientWidth), behavior: "instant" });
        return;
      }
      const li = e.target.closest(".it"), to = li && (d > 0 ? li.nextElementSibling : li.previousElementSibling);
      if (!to) return;
      const go = e.target.dataset.go;
      ($(`[data-go="${go}"]`, to) || $("[data-go]", to)).focus();
    });
    // 초점이 간 자료는 줄 안에서 다 보이게 한다
    track.addEventListener("focusin", (e) => {
      const li = e.target.closest(".it");
      if (!li || !e.target.matches(":focus-visible")) return;
      const a = li.offsetLeft - track.scrollLeft;
      if (a < 0 || a + li.offsetWidth > track.clientWidth) track.scrollTo({ left: left(li), behavior: "instant" });
    });
    let raf = 0;
    const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); saveSoon(); }); };
    track.addEventListener("scroll", later, { passive: true });
    if ("ResizeObserver" in window) new ResizeObserver(update).observe(track);
    else update();
    return { track, update, show: (el) => { track.scrollTo({ left: left(el), behavior: "instant" }); } };
  }

  /* ---------- 1. 이번 주 자료 ---------- */
  function renderWeek() {
    const el = $("#weekBody"), x = WEEKLY[0];
    if (!x) { el.innerHTML = `<p class="bs-loading">첫 리포트를 준비하고 있습니다</p>`; return; }
    // 7일이 지난 자료에는 "이번 주"를 쓰지 않는다
    const [y, m, d] = x.date.split(".").map(Number);
    if (Date.now() - new Date(y, m - 1, d) > 8 * 864e5) {
      $("#h-week").textContent = "최신 자료";
      $('.bs-jump a[href="#week"]').textContent = "최신 자료";
    }
    const r = x.report, c = x.cards, a = r || c;
    const meta = [`<time>${esc(x.date)}</time>`, esc(B.authorOf(a)), r && r.pages ? `${r.pages}쪽` : "", r && r.minutes ? `읽는 시간 약 ${r.minutes}분` : ""].filter(Boolean).join(" · ");
    el.className = "wk" + (c ? "" : " no-cards") + (r ? "" : " no-report");
    el.innerHTML = `
      ${r ? `<article class="wk-report" data-id="${esc(x.id)}">
        <a class="wk-cover" href="${esc(B.detailURL(r))}" tabindex="-1" aria-hidden="true">${img(B.coverOf(r), { when: "now", large: true })}</a>
        <div class="wk-head">
          <p class="wk-meta">${meta}</p>
          <h3>${esc(x.title)}</h3>
        </div>
        <div class="wk-body">
          <p class="wk-deck">${esc(deckOf(x))}</p>
          ${r.highlights ? `<ul class="wk-points">${r.highlights.slice(0, 2).map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
          <div class="wk-act">
            <a class="btn btn-primary" data-go="report" href="${esc(B.detailURL(r))}" aria-label="리포트 소개: ${esc(x.title)}">리포트 소개</a>
            ${r.pdf ? `<a class="btn btn-outline" data-go="report" href="${esc(B.viewerURL(r))}" aria-label="바로 읽기: ${esc(x.title)}">바로 읽기</a>` : ""}
          </div>
          ${r.notice ? `<details class="bs-notice"><summary>자료와 유의 사항</summary><p>${esc(r.notice)}</p></details>` : ""}
        </div>
      </article>` : ""}
      ${c ? `<div class="wk-cards" role="group" aria-label="카드뉴스: ${esc(c.title)}">
        <div class="wk-cards-head"><h3>카드뉴스</h3><span class="pos" aria-live="polite"></span>${arrow("prev", "이전 장")}${arrow("next", "다음 장")}</div>
        <div class="track" tabindex="0" role="group" aria-label="카드뉴스 ${c.slides.length}장. 좌우 화살표로 넘깁니다">
          ${c.slides.map((s, i) => `<figure class="sl"><img ${i ? "data-src" : "src"}="${esc(s)}" alt="${esc((c.alts || [])[i] || `${c.title} ${i + 1}장`)}" width="800" height="1000" decoding="async"></figure>`).join("")}
        </div>
        <button type="button" class="wk-large" data-large>크게 보기</button>
      </div>` : ""}`;
    if (!c) return;
    loadNear(el);
    let at = 0;
    const s = strip($(".wk-cards", el), { onMove: (i) => { at = i; } });
    tracks.week = s.track;
    $("[data-large]", el).addEventListener("click", (e) => openViewer(x, e.currentTarget, at));
    $$(".sl", el).forEach((f, i) => f.addEventListener("click", () => openViewer(x, $("[data-large]", el), i)));
  }

  /* ---------- 2. 주제별 줄 ---------- */
  const tracks = {}, strips = {};
  function renderRows() {
    const el = $("#rows");
    el.innerHTML = ROWS.map((t, i) => `
      <section class="row" id="t-${esc(t.id)}" aria-labelledby="h-${esc(t.id)}">
        <div class="wrap row-head">
          <h3 id="h-${esc(t.id)}" tabindex="-1">${esc(t.name)}</h3>
          ${t.items.length > 1 ? `<button type="button" class="row-more" data-topic="${esc(t.id)}" aria-label="${esc(t.name)} ${t.items.length}편 모두 보기">${t.items.length}편 모두 보기</button>` : `<span class="pos">1편</span>`}
          <a class="row-skip" href="${i + 1 < ROWS.length ? "#t-" + esc(ROWS[i + 1].id) : "#industry"}">다음 주제로 건너뛰기</a>
          <span class="row-nav"><span class="pos" aria-hidden="true"></span>${arrow("prev", `${t.name} 이전 자료`)}${arrow("next", `${t.name} 다음 자료`)}</span>
        </div>
        <ul class="track" role="list">${t.items.map((x) => weeklyCard(x, { when: "near" })).join("")}</ul>
      </section>`).join("");
    loadNear(el);
    ROWS.forEach((t) => {
      strips[t.id] = strip($("#t-" + t.id));
      tracks[t.id] = strips[t.id].track;
    });
    el.addEventListener("click", (e) => {
      const more = e.target.closest(".row-more");
      if (more) openAll({ topic: more.dataset.topic });
    });
  }

  /* ---------- 3. 산업 분석: 산업을 고르면 보고서와 지도가 함께 ---------- */
  let industryId = GROUPS.length ? GROUPS[0].id : "";
  function industrySide(r) {
    if (!r) return "";
    const title = B.headTitle(r);
    const isMap = !!r.page && !r.pdf;
    const acts = isMap
      ? [[r.page, "지도 열기"], [B.detailURL(r), "지도 소개"]]
      : [[B.detailURL(r), "리포트 소개"], ...(r.pdf ? [[B.viewerURL(r), "바로 읽기"]] : [])];
    return `
      <article class="ind-side">
        <a class="ind-cover" href="${esc(acts[0][0])}" tabindex="-1" aria-hidden="true">${img(B.coverOf(r))}</a>
        <div>
          <p class="ind-kind">${isMap ? "산업 지도" : "보고서"} <time>${esc(r.date)}</time></p>
          <h3>${esc(title)}</h3>
          <p class="ind-sum">${esc(r.summary)}</p>
          <div class="ind-act">${acts.map(([href, label], i) =>
            `<a class="btn btn-sm ${i ? "btn-outline" : "btn-primary"}" data-go="industry" href="${esc(href)}" aria-label="${label}: ${esc(title)}">${label}</a>`).join("")}</div>
        </div>
      </article>`;
  }
  function drawIndustry(id, focus) {
    const g = GROUPS.find((x) => x.id === id) || GROUPS[0];
    industryId = g.id;
    $$(".ind-tabs button").forEach((b) => {
      const on = b.dataset.id === g.id;
      b.setAttribute("aria-selected", String(on));
      b.tabIndex = on ? 0 : -1;
      if (!on) return;
      if (focus) b.focus({ preventScroll: true });
      // 고른 산업이 단추 줄에서 보이게 한다(휴대폰에서는 단추 줄이 가로로 넘어간다)
      const row = b.parentElement;
      row.scrollTo({ left: b.offsetLeft - (row.clientWidth - b.offsetWidth) / 2, behavior: "instant" });
      $("#indPanel").setAttribute("aria-labelledby", b.id);
    });
    const notes = [["보고서", g.report], ["산업 지도", g.map]].filter(([, r]) => r && r.notice);
    $("#indPanel").innerHTML = `
      <div class="ind-pair${g.report && g.map ? "" : " one"}">${industrySide(g.report)}${industrySide(g.map)}</div>
      ${notes.length ? `<details class="bs-notice"><summary>자료와 유의 사항</summary>${notes.map(([k, r]) => `<p><b>${k}</b> ${esc(r.notice)}</p>`).join("")}</details>` : ""}`;
  }
  function renderIndustry() {
    const el = $("#industryBody");
    if (!GROUPS.length) { el.innerHTML = `<p class="bs-loading">첫 산업 분석을 준비하고 있습니다</p>`; return; }
    el.innerHTML = `
      <div class="ind-tabs" role="tablist" aria-label="산업 고르기">${GROUPS.map((g, i) =>
        `<button type="button" role="tab" id="ind-${i}" aria-controls="indPanel" data-id="${esc(g.id)}">${esc(g.name)}</button>`).join("")}</div>
      <div id="indPanel" role="tabpanel" tabindex="-1"></div>`;
    const bar = $(".ind-tabs", el);
    bar.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (b) { drawIndustry(b.dataset.id); save(); }
    });
    bar.addEventListener("keydown", (e) => {
      const n = GROUPS.length, i = GROUPS.findIndex((g) => g.id === industryId);
      const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
      if (to === undefined || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      drawIndustry(GROUPS[to].id, true);
      save();
    });
    drawIndustry(industryId);
  }

  /* ---------- 4. 전체 보기와 검색 ---------- */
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
  // 제목이나 키워드가 아니라 요약에서 찾았으면 그 부분을 보여 준다
  function noteOf(a, words) {
    const w = words.find((k) => !tight(a.title).includes(k));
    if (!w) return "";
    const src = a.tags.find((t) => norm(t).includes(w)) || a.sum.find((s) => norm(s).includes(w));
    if (!src) return "";
    const i = norm(src).indexOf(w), from = Math.max(0, i - 14);
    return (a.tags.includes(src) ? "키워드 " : "") + (from ? "..." : "") + esc(src.slice(from, i)) + `<mark>${esc(src.slice(i, i + w.length))}</mark>` + esc(src.slice(i + w.length, i + w.length + 26)) + (i + w.length + 26 < src.length ? "..." : "");
  }

  let view = "home", filter = { kind: "", topic: "", q: "" }, shown = PAGE;
  const input = $("#q"), toggle = $("#toggleAll"), all = $("#all"), home = $("#home");

  function buildAll() {
    all.innerHTML = `<div class="wrap">
      <h2 id="h-all" tabindex="-1">전체 보기</h2>
      <div class="all-tools">
        <div class="all-kinds" role="group" aria-label="자료 종류">${KINDS.map(([k, n]) => `<button type="button" data-kind="${k}">${n}</button>`).join("")}</div>
        <label class="all-topic">주제 <select id="topicPick"><option value="">전체</option>${ROWS.map((t) => `<option value="${esc(t.id)}">${esc(t.name)}</option>`).join("")}</select></label>
      </div>
      <p class="all-count" id="allCount"></p>
      <p class="all-note" id="allNote" hidden>산업 분석은 투자 권유나 종목 추천이 아닙니다</p>
      <p class="sr-only" role="status" id="allStatus"></p>
      <ul class="all-grid" role="list"></ul>
      <div class="all-none" hidden><p></p><button type="button" class="btn btn-outline" data-clear>조건 지우기</button></div>
      <p class="all-more"><button type="button" class="btn btn-outline">더 보기</button></p>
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
    $("[data-clear]", all).addEventListener("click", () => {
      filter = { kind: "", topic: "", q: "" };
      input.value = "";
      refilter();
      input.focus({ preventScroll: true });
    });
    $(".all-more button", all).addEventListener("click", () => {
      const from = shown;
      shown += PAGE;
      drawAll(from);
      save();
      const next = $$(".all-grid .it", all)[from];
      if (next) $(".is-main", next).focus({ preventScroll: true });
    });
  }
  function drawAll(from) {
    const got = find(filter), words = wordsOf(filter.q);
    const grid = $(".all-grid", all);
    const html = got.slice(from || 0, shown).map((a) => {
      const note = words.length ? noteOf(a, words) : "";
      return a.ind ? industryCard(a.ind, { note }) : weeklyCard(a.x, { h: "h3", cardsFirst: filter.kind === "cardnews", note });
    }).join("");
    if (from) grid.insertAdjacentHTML("beforeend", html);
    else grid.innerHTML = html;
    $(".all-more", all).hidden = got.length <= shown;
    const t = TOPIC_LIST.find((k) => k.id === filter.topic);
    const label = [t && t.name, filter.q.trim() && `‘${filter.q.trim()}’`].filter(Boolean).join(", ");
    $("#allCount").textContent = (label ? label + " " : "") + `${got.length}건` + (got.length > shown ? ` 중 ${shown}건 표시` : "");
    $(".all-none", all).hidden = got.length > 0;
    $(".all-none p", all).textContent = `${label ? label + "에 " : ""}맞는 자료가 없습니다`;
    $("#allCount").hidden = !got.length;
    $("#allNote").hidden = !got.some((a) => a.ind);
    $$(".all-kinds button", all).forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.kind === filter.kind)));
    $("#topicPick").value = filter.topic;
    clearTimeout(drawAll.t);
    drawAll.t = setTimeout(() => { $("#allStatus").textContent = got.length ? `${label ? label + " " : ""}${got.length}건` : $(".all-none p", all).textContent; }, 500);
  }
  function show(v) {
    view = v;
    const on = v === "all";
    all.hidden = !on;
    home.hidden = on;
    toggle.textContent = on ? "주제별로 보기" : "전체 보기";
    document.documentElement.classList.toggle("bs-is-all", on);
    if (on) drawAll();
    watchAsk();
  }

  /* ---------- 산업 분석을 보는 동안 상단 "질문" 단추를 숨긴다 ---------- */
  // 주제별 보기: 산업 분석이 화면 가운데(45%~55%)에 걸리면 숨기고, 그 자리에서 화면 높이의 10%를 더 벗어나야
  // 다시 보인다(경계에서 깜박이지 않게). 전체 보기: 종류로 산업 분석을 골랐을 때 숨긴다
  let askOff = false, askRaf = 0;
  function industryInView() {
    if (view === "all") return filter.kind === "industry";
    const r = $("#industry").getBoundingClientRect(), more = askOff ? 0.1 : 0;
    return r.top < innerHeight * (0.55 + more) && r.bottom > innerHeight * (0.45 - more);
  }
  function watchAsk() {
    if (!askRaf) askRaf = requestAnimationFrame(() => {
      askRaf = 0;
      const off = industryInView();
      if (off === askOff) return;
      if (off) closeAsk();
      askOff = off;
      B.hideChat(off);
    });
  }
  // 열린 대화창은 먼저 닫는다. 초점이 대화창이나 단추에 있었으면 지금 보는 구역의 제목으로 옮긴다
  function closeAsk() {
    const ask = $("header .ask-btn"), at = document.activeElement;
    if (!ask) return;
    if (ask.getAttribute("aria-expanded") === "true") ask.click();
    if (at === ask || at.matches("[data-bilab-chat]")) {
      const h = $(view === "all" ? "#h-all" : "#h-industry");
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    } else if (at !== document.activeElement) {
      if (at === document.body) ask.blur();
      else at.focus({ preventScroll: true });
    }
  }

  /* ---------- 주소와 위치 ---------- */
  // 주소: ?view=all&kind=&topic=&q= (전체 보기). 예전 주소 #cardnews, #industry, ?topic=, ?cn= 도 받는다
  // 위치: 세로 위치, 줄마다 넘긴 자리, 고른 산업, 펼친 개수를 history.state 에 둔다
  function urlOf(v, f) {
    const p = new URLSearchParams();
    if (v === "all") {
      p.set("view", "all");
      ["kind", "topic", "q"].forEach((k) => { const s = String(f[k] || "").trim(); if (s) p.set(k, s); });
    }
    return location.pathname + (String(p) ? "?" + p : "");
  }
  let ready = false, lastItem = "", byKey = false;
  const snapshot = () => ({
    bs: 1, y: Math.round(scrollY), rows: Object.fromEntries(Object.entries(tracks).filter(([, t]) => t.clientWidth).map(([k, t]) => [k, Math.round(t.scrollLeft)])),
    ind: industryId, shown, item: lastItem, byKey,
  });
  let kept = {}; // 전체 보기에 있는 동안 잴 수 없는 줄 위치
  function save() {
    if (!ready) return;
    const s = snapshot();
    kept = s.rows = { ...kept, ...s.rows };
    if (dialog && dialog.open) { s.cn = vItem.id; s.slide = vAt; } // 카드뉴스 창과 보던 장도 함께 기억한다
    try { history.replaceState({ ...history.state, ...s }, ""); } catch (e) { /* 막혀 있으면 위치만 잊는다 */ }
  }
  let timer = 0;
  function saveSoon() { clearTimeout(timer); timer = setTimeout(save, 250); }

  function placeRows(rows) {
    kept = { ...kept, ...(rows || {}) };
    Object.entries(tracks).forEach(([k, t]) => { if (kept[k] !== undefined && t.clientWidth) t.scrollTo({ left: kept[k], behavior: "instant" }); });
  }
  const jump = (y) => scrollTo({ top: y, behavior: "instant" });
  function restore(s) {
    if (s.ind && GROUPS.length) drawIndustry(s.ind);
    placeRows(s.rows);
    jump(s.y || 0);
    if (s.item && s.byKey) {
      const el = $(`${view === "all" ? "#all" : "#home"} [data-id="${CSS.escape(s.item)}"] [data-go]`);
      if (el) el.focus({ preventScroll: true });
    }
  }
  const toBar = () => { const y = $("#bar").getBoundingClientRect().top + scrollY - 118; if (scrollY > y) jump(y); };

  function openAll(f, { keepFocus } = {}) {
    save();
    filter = { kind: "", topic: "", q: "", ...f };
    shown = PAGE;
    history.pushState({}, "", urlOf("all", filter));
    show("all");
    toBar();
    if (!keepFocus) $("#h-all").focus({ preventScroll: true });
    save();
  }
  function refilter() {
    shown = PAGE;
    drawAll();
    watchAsk();
    history.replaceState(history.state, "", urlOf("all", filter));
    save();
  }
  function openHome(target) {
    save();
    history.pushState({}, "", urlOf("home") + (target || ""));
    filter = { kind: "", topic: "", q: "" };
    input.value = "";
    show("home");
    placeRows();
    if (target) goTo(target.slice(1)); else toBar();
    save();
  }
  function goTo(id, focus) {
    const el = document.getElementById(id);
    if (!el) return false;
    el.scrollIntoView({ behavior: "instant", block: "start" });
    const h = $("h2,h3", el);
    if (focus && h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
    return true;
  }

  // 깨진 주소(#%E0%A4%A)는 # 이 없는 것으로 본다
  function hashId() {
    try { return decodeURIComponent(location.hash.slice(1)); } catch (e) { return ""; }
  }
  // 주소를 읽어 화면을 정한다. first: 페이지를 새로 열었을 때
  function route(first) {
    const p = new URLSearchParams(location.search), hash = hashId();
    const cn = p.get("cn"), topic = ROWS.some((t) => t.id === p.get("topic")) ? p.get("topic") : "";
    const item = cn && WEEKLY.find((x) => x.id === cn && x.cards);
    const wantAll = p.get("view") === "all" || (hash === "cardnews" && !item);
    if (wantAll) {
      const kind = p.get("kind") || (hash === "cardnews" ? "cardnews" : "");
      filter = { kind: KINDS.some(([k]) => k === kind) ? kind : "", topic, q: p.get("q") || "" };
      input.value = filter.q;
      if (history.state && history.state.shown) shown = history.state.shown;
      show("all");
    } else {
      input.value = "";
      show("home");
    }
    if (!first) return;

    const s = history.state && history.state.bs ? history.state : takeReturn(hash);
    if (s) {
      if (s.url && s.url !== location.pathname + location.search + location.hash) {
        history.replaceState({}, "", s.url);
        shown = s.shown || PAGE;
        route(false);
      }
      restore(s);
      if (s.cn) { const x = WEEKLY.find((w) => w.id === s.cn); if (x) openViewer(x, null, s.slide || 0, true); }
      return;
    }
    if (item) {
      const t = topic && item.topics.includes(topic) ? topic : item.topics.find((k) => tracks[k]);
      const li = t && $(`[data-id="${CSS.escape(item.id)}"]`, tracks[t]);
      if (li) { strips[t].show(li); goTo("t-" + t); }
      openViewer(item, li && $('[data-go="cards"]', li), 0, true);
    } else if (wantAll) {
      if (hash || topic) toBar();
    } else if (hash === "industry") goTo("industry");
    else if (topic) goTo("t-" + topic);
    else if (hash && hash !== "report") goTo(hash);
  }

  // 리포트를 읽고 "목록" 링크로 돌아오면(새로 연 주소) 떠날 때의 화면으로 되돌린다. 한 번만 쓴다
  const RETURN = "bluespot-return";
  function leave(kind) {
    save();
    try {
      sessionStorage.setItem(RETURN, JSON.stringify({ ...history.state, url: location.pathname + location.search + location.hash, kind, at: Date.now() }));
    } catch (e) { /* 저장이 막혀 있으면 주제 줄만 찾아간다 */ }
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
    dialog.innerHTML = `
      <div class="vw-head"><b id="vwTitle">${esc(c.title)}</b><span class="pos" aria-live="polite"></span><button type="button" class="vw-close" aria-label="닫기"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg></button></div>
      <div class="vw-stage">${arrow("prev", "이전 장")}
        <div class="track" tabindex="0" role="group" aria-label="카드뉴스 ${c.slides.length}장. 좌우 화살표로 넘깁니다">${c.slides.map((s, i) =>
          `<figure class="sl"><img src="${esc(s)}" alt="${esc((c.alts || [])[i] || `${c.title} ${i + 1}장`)}" width="800" height="1000" decoding="async" ${Math.abs(i - vAt) > 1 ? 'loading="lazy"' : ""}></figure>`).join("")}</div>
        ${arrow("next", "다음 장")}</div>
      ${x.report ? `<a class="btn btn-primary vw-report" data-go="report" href="${esc(B.detailURL(x.report))}">이번 호 리포트 전체 보기</a>` : ""}`;
    if (!noPush) { save(); history.pushState({ ...history.state, cn: x.id }, ""); }
    vPushed = !noPush;
    dialog.showModal();
    document.documentElement.classList.add("nav-open");
    vStrip = strip(dialog, { onMove: (i) => { if (i !== vAt) { vAt = i; save(); } } }); // 장이 바뀔 때마다 바로 기억한다
    vStrip.track.scrollTo({ left: vAt * vStrip.track.clientWidth, behavior: "instant" });
    vStrip.update();
    vStrip.track.focus({ preventScroll: true });
  }
  function hideViewer() {
    if (!dialog || !dialog.open) return;
    clearTimeout(timer);
    dialog.close();
    document.documentElement.classList.remove("nav-open");
    if (vOpener && vOpener.isConnected) vOpener.focus({ preventScroll: true });
  }
  function closeViewer() {
    if (vPushed) { history.back(); return; } // 뒤로 가기와 같은 길. popstate 에서 닫는다
    hideViewer();
    const s = { ...history.state };
    delete s.cn; delete s.slide;
    history.replaceState(s, "", urlOf(view, filter)); // ?cn= 을 지워 새로 고쳐도 다시 열리지 않게 한다
    save();
  }

  /* ---------- 시작 ---------- */
  function start() {
    if (typeof REPORT_DATA === "undefined" || !B.esc) {
      $$(".bs-loading").forEach((p) => (p.textContent = "자료를 불러오지 못했습니다. 페이지를 새로 고쳐 주세요"));
      $("#bar").hidden = true; // 찾을 자료가 없다
      return;
    }
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    renderWeek();
    renderRows();
    renderIndustry();
    buildAll();

    // 카드 안의 단추. 떠날 때 주제를 기억해 두면 상세 페이지의 "목록" 링크가 그 줄로 돌아온다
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
      const row = go.closest(".row");
      B.rememberTopic(row ? row.id.slice(2) : view === "all" ? filter.topic : "");
      leave(go.dataset.go);
    });

    toggle.addEventListener("click", () => (view === "all" ? openHome() : openAll({})));
    $("#find").addEventListener("submit", (e) => {
      e.preventDefault();
      apply();
      input.blur(); // 휴대폰 자판을 내린다
    });
    let typing = 0;
    const apply = () => {
      clearTimeout(typing);
      const q = input.value;
      if (view !== "all") { if (q.trim()) openAll({ q }, { keepFocus: true }); return; }
      if (q === filter.q) return;
      filter.q = q;
      refilter();
      toBar();
    };
    input.addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(apply, 180); });

    $$(".bs-jump a").forEach((a) => a.addEventListener("click", (e) => {
      if (view !== "all") return; // 보통 때는 주소의 # 그대로 움직인다
      e.preventDefault();
      openHome(a.getAttribute("href"));
    }));

    // 이 페이지가 보이면 지난번에 고른 주제는 잊는다. 리포트로 갈 때 다시 적는다(뒤로 가기로 되살아난 때도)
    addEventListener("pageshow", () => B.rememberTopic(""));

    route(true);
    ready = true;
    save();
    addEventListener("scroll", saveSoon, { passive: true });
    addEventListener("scroll", watchAsk, { passive: true });
    addEventListener("resize", watchAsk);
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
      else if (hashId()) goTo(hashId(), true);
    });
  }
  // js/components.js 가 머리와 바닥 부분을 그린 다음에 시작한다(bluespot.html 에서 앞에 적는다).
  // 먼저 시작하면 페이지가 아직 짧아서 아래쪽 위치로 되돌리지 못한다
  document.addEventListener("DOMContentLoaded", start);
})();
