/* Trend Report list and Card News gallery + slide viewer (data: js/insights-data.js) */
(function () {
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
    );

  function emptyHTML(title, text) {
    return `<div class="insight-empty"><b>${title}</b><p>${text}</p></div>`;
  }

  /* ---------- Trend Report: latest report up top, then a filterable card grid ---------- */
  const PAGE = 9; // cards shown before "더 보기"

  // Cards rise in as they scroll into view, 0.05s apart within each batch that
  // enters together (one row, or the first screenful). The delay stops growing
  // after the sixth card so a long batch doesn't drag. Only the first render
  // animates; cards swapped in by the filter or "더 보기" just appear.
  function revealCards(grid) {
    const cards = grid.querySelectorAll(".rp-card");
    if (!cards.length || matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    cards.forEach((c) => c.classList.add("rp-rise"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.filter((e) => e.isIntersecting).forEach((e, i) => {
          e.target.style.transitionDelay = Math.min(i, 5) * 0.05 + "s";
          e.target.classList.add("rp-rise-in");
          io.unobserve(e.target);
        });
      },
      { rootMargin: "0px 0px -40px 0px" }
    );
    cards.forEach((c) => io.observe(c));
  }

  function featuredHTML(r, badge) {
    const B = window.BlueSpot;
    const tags = (r.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
    return `
      <article class="rp-feature">
        <a class="rp-feature-cover" href="${B.detailURL(r)}" tabindex="-1" aria-hidden="true">${B.coverHTML(r, true)}</a>
        <div class="rp-feature-body">
          <span class="rp-meta"><em class="tag news">${badge || "Latest"}</em><time>${esc(r.date)}</time></span>
          ${B.kickerHTML(r)}
          <h3><a href="${B.detailURL(r)}">${esc(B.headTitle(r))}</a></h3>
          ${B.bylineHTML(r)}
          ${r.summary ? `<p>${esc(r.summary)}</p>` : ""}
          ${tags ? `<div class="rp-tags">${tags}</div>` : ""}
          <div class="report-actions">
            <a href="${B.detailURL(r)}" class="btn btn-primary btn-sm">${r.page ? "지도 소개 →" : "리포트 소개 →"}</a>
            ${r.pdf ? `<a href="${B.viewerURL(r)}" class="btn btn-outline btn-sm">바로 읽기</a>` : ""}
            ${r.page ? `<a href="${esc(r.page)}" class="btn btn-outline btn-sm">지도 열기</a>` : ""}
          </div>
        </div>
      </article>`;
  }

  function renderReports() {
    const el = document.getElementById("reportList");
    if (!el || typeof REPORT_DATA === "undefined" || !window.BlueSpot) return;
    if (!REPORT_DATA.length) {
      el.innerHTML = emptyHTML("첫 리포트를 준비하고 있습니다", "매주 발행되는 Blue Spot Magazine 리포트가 이곳에 차례로 게시됩니다");
      return;
    }

    // topic buttons (REPORT_TOPICS): a report has one topic or a list of them
    const inTopic = (id) => REPORT_DATA.filter((r) => [].concat(r.topic || []).includes(id));
    const topics = (typeof REPORT_TOPICS === "undefined" ? [] : REPORT_TOPICS)
      .map((t) => ({ ...t, items: inTopic(t.id) }))
      .filter((t) => t.items.length);

    el.innerHTML = `
      <div class="rp-feature-slot"></div>
      <div class="rp-toolbar"${REPORT_DATA.length > 1 ? "" : " hidden"}>
        <h3 class="rp-toolbar-title">지난 리포트</h3>
        ${topics.length > 1 ? `<div class="rp-filter" role="group" aria-label="주제로 거르기">
          <button type="button" data-topic="">전체 <span>${REPORT_DATA.length}</span></button>
          ${topics.map((t) => `<button type="button" data-topic="${esc(t.id)}">${esc(t.name)} <span>${t.items.length}</span></button>`).join("")}
        </div>` : ""}
        <p class="sr-only" role="status"></p>
      </div>
      <div class="rp-grid"></div>
      <div class="rp-more" hidden><button type="button" class="btn btn-outline btn-sm">더 보기</button></div>`;

    const slot = el.querySelector(".rp-feature-slot");
    const toolbar = el.querySelector(".rp-toolbar");
    const title = el.querySelector(".rp-toolbar-title");
    const grid = el.querySelector(".rp-grid");
    const more = el.querySelector(".rp-more");
    const status = el.querySelector("[role=status]");
    const buttons = [...el.querySelectorAll(".rp-filter button")];
    let topic = null, shown = PAGE, first = true;

    // The address keeps the topic (?topic=choice) and the history entry keeps how
    // many cards were open, so coming back from a report shows the same list.
    function restore() {
      const want = new URLSearchParams(location.search).get("topic");
      topic = topics.find((t) => t.id === want) || null;
      shown = Math.max(PAGE, Number(history.state && history.state.shown) || 0);
    }
    function save() {
      const url = new URL(location.href);
      if (topic) url.searchParams.set("topic", topic.id);
      else url.searchParams.delete("topic");
      history.replaceState({ ...history.state, shown }, "", url);
      remember();
    }
    // also on every showing: a page brought back by the browser runs no other code
    const remember = () => window.BlueSpot.rememberTopic(topic && topic.id);
    window.addEventListener("pageshow", remember);

    function draw() {
      // "전체": the latest report is featured and the grid holds the rest;
      // a topic: every matching report, the latest included, goes in the grid
      const items = topic ? topic.items : REPORT_DATA.slice(1);
      slot.innerHTML = topic ? "" : featuredHTML(REPORT_DATA[0]);
      slot.hidden = !!topic;
      title.textContent = topic ? `‘${topic.name}’ 리포트 ${items.length}편` : "지난 리포트";
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.topic === (topic ? topic.id : ""))));
      grid.innerHTML = items.slice(0, shown).map(window.BlueSpot.cardHTML).join("");
      more.hidden = items.length <= shown;
      toolbar.hidden = REPORT_DATA.length < 2;
      if (first) revealCards(grid);
      first = false;
    }

    buttons.forEach((b) =>
      b.addEventListener("click", () => {
        const top = b.getBoundingClientRect().top;
        topic = topics.find((t) => t.id === b.dataset.topic) || null;
        shown = PAGE;
        draw();
        save();
        status.textContent = topic ? title.textContent : `전체 리포트 ${REPORT_DATA.length}편`;
        // the latest report above the buttons comes and goes: keep the pressed
        // button where the reader's finger is
        window.scrollBy({ top: b.getBoundingClientRect().top - top, behavior: "instant" });
        showPressed("smooth");
      })
    );
    more.querySelector("button").addEventListener("click", () => {
      const from = grid.children.length;
      shown += PAGE;
      draw();
      save();
      status.textContent = `${grid.children.length}편까지 표시`;
      if (more.hidden) grid.children[from].focus({ preventScroll: true }); // the pressed button is gone
    });

    // on phones the buttons are one row that scrolls sideways
    function showPressed(behavior) {
      center(buttons.find((b) => b.getAttribute("aria-pressed") === "true"), behavior);
    }
    function center(on, behavior) {
      if (!on) return;
      const row = on.parentElement;
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      row.scrollTo({ left: on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2, behavior: still ? "instant" : behavior });
    }

    restore();
    draw();
    if (!buttons.length) return;
    // runs now, and again when the panel is shown by its tab or the phone is turned
    if ("ResizeObserver" in window) new ResizeObserver(() => showPressed("instant")).observe(buttons[0].parentElement);
    else showPressed("instant");
    // keyboard only: moving the row under a finger or mouse would make it miss
    buttons.forEach((b) => b.addEventListener("focus", () => b.matches(":focus-visible") && center(b, "instant")));
  }

  /* ---------- 산업 분석: 전체(쌍) · 보고서 · 산업 지도 세부 탭 ---------- */
  function renderIndustry() {
    const el = document.getElementById("industryList");
    if (!el || typeof INDUSTRY_DATA === "undefined" || !window.BlueSpot) return;
    if (!INDUSTRY_DATA.length) {
      el.innerHTML = emptyHTML("첫 산업 분석을 준비하고 있습니다", "산업 분석 리포트가 이곳에 차례로 게시됩니다");
      return;
    }

    const reports = INDUSTRY_DATA.filter((r) => Boolean(r.pdf));
    const maps = INDUSTRY_DATA.filter((r) => Boolean(r.page));

    el.innerHTML = `
      <div class="rp-toolbar" style="margin-top:0;margin-bottom:20px;">
        <h3 class="rp-toolbar-title"></h3>
        <div class="rp-filter" role="group" aria-label="산업 분석 유형으로 거르기">
          <button type="button" aria-pressed="true" data-kind="all">전체 (${INDUSTRY_DATA.length})</button>
          <button type="button" aria-pressed="false" data-kind="report">보고서 (${reports.length})</button>
          <button type="button" aria-pressed="false" data-kind="map">산업 지도 (${maps.length})</button>
        </div>
      </div>
      <div class="rp-feature-slot"></div>
      <div class="rp-grid"></div>`;

    const title = el.querySelector(".rp-toolbar-title");
    const slot = el.querySelector(".rp-feature-slot");
    const grid = el.querySelector(".rp-grid");
    let kind = "all";

    function draw() {
      if (kind === "report") {
        title.textContent = `산업 보고서 ${reports.length}편`;
        slot.innerHTML = reports.length ? featuredHTML(reports[0], "산업 보고서") : "";
        grid.innerHTML = reports.slice(1).map(window.BlueSpot.cardHTML).join("");
      } else if (kind === "map") {
        title.textContent = `인터랙티브 산업 지도 ${maps.length}편`;
        slot.innerHTML = maps.length ? featuredHTML(maps[0], "산업 지도") : "";
        grid.innerHTML = maps.slice(1).map(window.BlueSpot.cardHTML).join("");
      } else {
        title.textContent = `산업별 보고서 · 지도 전체 (${INDUSTRY_DATA.length}편)`;
        slot.innerHTML = "";
        grid.innerHTML = INDUSTRY_DATA.map(window.BlueSpot.cardHTML).join("");
      }
      revealCards(grid);
    }

    el.querySelectorAll(".rp-filter button").forEach((b) =>
      b.addEventListener("click", () => {
        kind = b.dataset.kind;
        el.querySelectorAll(".rp-filter button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
        draw();
      })
    );
    draw();
  }

  /* ---------- Card News ---------- */
  function renderCardNews() {
    const el = document.getElementById("cardnewsGrid");
    if (!el || typeof CARDNEWS_DATA === "undefined") return;
    if (!CARDNEWS_DATA.length) {
      el.classList.add("is-empty");
      el.innerHTML = emptyHTML("첫 카드뉴스를 준비하고 있습니다", "매주 발행되는 카드뉴스가 이곳에 차례로 게시됩니다");
      return;
    }
    el.innerHTML = CARDNEWS_DATA.map((c, i) => {
      const n = (c.slides || []).length;
      const cover = n ? `<img src="${esc(c.slides[0])}" alt="" loading="lazy">` : "";
      return `
      <button type="button" class="cardnews-card" data-index="${i}" aria-label="${esc(c.title)} 카드뉴스 보기 (${n}장)">
        <span class="cardnews-cover">${cover}<span class="cardnews-count">${n}장</span></span>
        <span class="cardnews-body">
          <time>${esc(c.date)}</time>
          <b>${esc(c.title)}</b>
          ${window.BlueSpot ? window.BlueSpot.bylineHTML(c) : ""}
          ${c.summary ? `<span>${esc(c.summary)}</span>` : ""}
        </span>
      </button>`;
    }).join("");
    el.querySelectorAll(".cardnews-card").forEach((btn) =>
      btn.addEventListener("click", () => openViewer(Number(btn.dataset.index), btn))
    );
  }

  // Slide viewer: a native <dialog> (focus trap + ESC for free) holding a
  // horizontal scroll-snap track, so touch swipe works without any gesture
  // code; the buttons and arrow keys just scroll the track one slide over.
  let dialog, track, counter, titleEl, authorEl, prevBtn, nextBtn, opener;

  function buildViewer() {
    dialog = document.createElement("dialog");
    dialog.className = "cn-viewer";
    dialog.setAttribute("aria-labelledby", "cnTitle");
    dialog.innerHTML = `
      <div class="cn-head">
        <b id="cnTitle"></b>
        <span class="cn-author" hidden></span>
        <span class="cn-counter" aria-live="polite"></span>
        <button type="button" class="cn-close" aria-label="닫기">×</button>
      </div>
      <div class="cn-stage">
        <button type="button" class="cn-nav cn-prev" aria-label="이전 장">‹</button>
        <div class="cn-track" tabindex="0"></div>
        <button type="button" class="cn-nav cn-next" aria-label="다음 장">›</button>
      </div>
      <a class="cn-report" hidden></a>`;
    document.body.appendChild(dialog);
    track = dialog.querySelector(".cn-track");
    counter = dialog.querySelector(".cn-counter");
    titleEl = dialog.querySelector("#cnTitle");
    authorEl = dialog.querySelector(".cn-author");
    prevBtn = dialog.querySelector(".cn-prev");
    nextBtn = dialog.querySelector(".cn-next");

    const step = (d) => track.scrollBy({ left: d * track.clientWidth, behavior: "smooth" });
    prevBtn.addEventListener("click", () => step(-1));
    nextBtn.addEventListener("click", () => step(1));
    dialog.querySelector(".cn-close").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (e) => {
      if (e.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); step(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); }
    });
    track.addEventListener("scroll", updateCounter, { passive: true });
    dialog.addEventListener("close", () => {
      document.documentElement.classList.remove("nav-open");
      if (opener) opener.focus();
    });
  }

  function updateCounter() {
    const total = track.children.length;
    const i = Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    counter.textContent = `${Math.min(i + 1, total)} / ${total}`;
    prevBtn.disabled = i <= 0;
    nextBtn.disabled = i >= total - 1;
  }

  function reportOf(c) {
    if (!c.week || typeof REPORT_DATA === "undefined") return null;
    return REPORT_DATA.find((r) => r.week === c.week) || null;
  }

  function openViewer(index, from) {
    const c = CARDNEWS_DATA[index];
    if (!c) return;
    if (!dialog) buildViewer();
    opener = from;
    titleEl.textContent = c.title;
    const author = window.BlueSpot ? window.BlueSpot.authorOf(c) : "";
    authorEl.textContent = author;
    authorEl.hidden = !author;
    // alts: each slide's text, for screen readers and search; else "제목 N장"
    const alts = c.alts || [];
    track.innerHTML = (c.slides || [])
      .map(
        (src, i) =>
          `<figure class="cn-slide"><img src="${esc(src)}" alt="${esc(alts[i] || `${c.title} ${i + 1}장`)}" ${i > 1 ? 'loading="lazy"' : ""}></figure>`
      )
      .join("");
    // same-week report, if any: a link under the slides
    const report = reportOf(c);
    const link = dialog.querySelector(".cn-report");
    link.hidden = !report;
    dialog.classList.toggle("has-report", !!report);
    if (report) {
      link.href = `report.html?w=${encodeURIComponent(report.week)}`;
      link.textContent = "이번 호 리포트 전체 보기 →";
    }
    dialog.showModal();
    document.documentElement.classList.add("nav-open"); // reuses the menu's scroll lock
    track.scrollLeft = 0;
    updateCounter();
    track.focus();
  }

  // Report / Card News / 산업 분석 tabs on one page. The hash (#report, #cardnews, #industry)
  // selects the tab so the footer and home links can open either directly.
  function initTabs() {
    const tabs = document.querySelectorAll(".insight-tabs .pub-tab");
    if (!tabs.length) return;
    const panels = document.querySelectorAll("[data-insight-group]");
    function activate(target, push) {
      const tab = [...tabs].find((t) => t.dataset.target === target) || tabs[0];
      tabs.forEach((t) => {
        const on = t === tab;
        t.classList.toggle("active", on);
        t.setAttribute("aria-selected", String(on));
        t.tabIndex = on ? 0 : -1;
      });
      panels.forEach((p) => (p.hidden = p.dataset.insightGroup !== tab.dataset.target));
      if (window.BlueSpot) window.BlueSpot.hideChat(tab.dataset.target === "industry"); // 산업 분석 탭에서만 챗봇 단추를 숨긴다
      if (push) history.replaceState(history.state, "", "#" + tab.dataset.target);
    }
    tabs.forEach((t, i) => {
      t.addEventListener("click", () => activate(t.dataset.target, true));
      t.addEventListener("keydown", (e) => {
        const n = tabs.length;
        const to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1 }[e.key];
        if (to === undefined || e.ctrlKey || e.altKey || e.metaKey) return;
        e.preventDefault();
        tabs[to].focus();
        activate(tabs[to].dataset.target, true);
      });
    });
    const fromHash = () => activate(location.hash.slice(1), false);
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }

  // bluespot.html?cn=2026-W44#cardnews opens that week's card news straight away
  // (the report detail page links here)
  function openFromURL() {
    const want = new URLSearchParams(location.search).get("cn");
    if (!want || typeof CARDNEWS_DATA === "undefined") return;
    const i = CARDNEWS_DATA.findIndex((c) => c.week === want);
    if (i >= 0) openViewer(i, document.querySelector(`.cardnews-card[data-index="${i}"]`));
  }

  document.addEventListener("DOMContentLoaded", () => {
    initTabs();
    renderReports();
    renderIndustry();
    renderCardNews();
    openFromURL();
  });
})();
