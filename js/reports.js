/* Trend Report helpers shared by the Blue Spot list (insights.js) and the
   report detail page (report-detail.js). data: js/insights-data.js */
(function () {
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"]/g, (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]
    );

  // author: "홍길동" or ["홍길동", "김철수"] → "홍길동, 김철수"
  function authorOf(x) {
    const a = x && x.author;
    return (Array.isArray(a) ? a : a ? [a] : []).filter(Boolean).join(", ");
  }

  // its own line under the title: in the narrow two-column cards a name next to
  // the date wraps and would start the new line with the separator
  function bylineHTML(x) {
    const a = authorOf(x);
    return a ? `<span class="rp-by" title="${esc(a)}">${esc(a)}</span>` : "";
  }

  // week ("2026-W44") is only the address key; pages show the date, not the week
  const detailURL = (r) => `report.html?w=${encodeURIComponent(r.week)}`;
  const viewerURL = (r) => `report-view.html?w=${encodeURIComponent(r.week)}`;

  // 산업 분석 made as one web page (page) instead of a PDF: the list shows its
  // short name (tab), and pair links two items about the same industry both ways
  const listTitle = (r) => r.tab || r.title;
  function pairOf(r, list) {
    if (!r || !list) return null;
    return list.find((x) => x !== r && (x.week === r.pair || x.pair === r.week)) || null;
  }

  // The topic row a report was opened from, kept for this browser tab only, so
  // "리포트 목록" goes back to it. Storage can be blocked: then the list opens at the top.
  const TOPIC_KEY = "bluespot-topic";
  function rememberTopic(id) {
    try {
      if (id) sessionStorage.setItem(TOPIC_KEY, id);
      else sessionStorage.removeItem(TOPIC_KEY);
    } catch (e) { /* storage blocked */ }
  }
  // Every link back to the Blue Spot page carries the topic, whichever tab it opens.
  // cn: the week whose card news to open
  function listURL(tab, cn) {
    const q = new URLSearchParams();
    try {
      const id = sessionStorage.getItem(TOPIC_KEY);
      if (id) q.set("topic", id);
    } catch (e) { /* storage blocked */ }
    if (cn) q.set("cn", cn);
    return "bluespot.html" + (String(q) ? "?" + q : "") + (tab ? "#" + tab : "");
  }

  // The address key finds its list: weekly reports, or the 산업 분석 section.
  // home is where "목록" links go back to.
  function findReport(want) {
    const weekly = typeof REPORT_DATA !== "undefined" ? REPORT_DATA : [];
    const industry = typeof INDUSTRY_DATA !== "undefined" ? INDUSTRY_DATA : [];
    const isIndustry = !!want && industry.some((r) => r.week === want);
    const list = isIndustry ? industry : weekly;
    const index = want ? list.findIndex((r) => r.week === want) : 0;
    return { list, index, report: list[index], isIndustry, home: listURL(isIndustry ? "industry" : "") };
  }

  // download name from the title, minus characters file systems reject
  const fileName = (r) => (r.title || "report").replace(/[\\/:*?"<>|]/g, "").trim() + ".pdf";

  // The cover defaults to the PDF's first page saved next to it
  // (files/reports/2026-W44.pdf → 2026-W44.jpg, made by tools/report-cover.py).
  function coverOf(r) {
    if (r.cover) return r.cover;
    return r.pdf ? r.pdf.replace(/\.pdf$/i, ".jpg") : "";
  }

  // The designed placeholder always sits underneath; the image covers it and
  // removes itself if the file is missing, so a report without a cover still looks set.
  function coverHTML(r, eager) {
    const src = coverOf(r);
    return `
      <span class="rp-cover">
        <span class="rp-cover-ph" aria-hidden="true">
          <small>BLUE SPOT</small>
          <b>Magazine</b>
          <span>${esc(r.date)}</span>
        </span>
        ${src ? `<img src="${esc(src)}" alt="" ${eager ? "" : 'loading="lazy"'} onerror="this.remove()">` : ""}
      </span>`;
  }

  // 산업 보고서(PDF)는 제목을 크게, 호수와 산업 이름(tab)을 그 위에 작게 보여 준다
  const isIssue = (r) => !!(r.pdf && r.tab);
  const headTitle = (r) => (isIssue(r) ? r.title : listTitle(r));
  function kickerHTML(r) {
    return isIssue(r) ? `<span class="rp-kicker">${r.tab.split(" · ").map((t) => `<span>${esc(t)}</span>`).join(" · ")}</span>` : "";
  }

  function cardHTML(r) {
    const tags = (r.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");
    return `
      <a class="rp-card" href="${detailURL(r)}">
        ${coverHTML(r)}
        <span class="rp-card-body">
          <span class="rp-meta"><time>${esc(r.date)}</time></span>
          ${kickerHTML(r)}
          <strong>${esc(headTitle(r))}</strong>
          ${bylineHTML(r)}
          ${r.summary ? `<span class="rp-sum">${esc(r.summary)}</span>` : ""}
          ${tags ? `<span class="rp-tags">${tags}</span>` : ""}
        </span>
      </a>`;
  }

  // 산업 분석 상세·PDF 보기, 그리고 목록(bluespot.html)에서 산업 분석을 보는 동안에는 챗봇 단추(js/bilab-chat.js, [data-bilab-chat])를 숨긴다.
  // 모양은 css/style.css 의 html.no-chat 규칙, 목록에서는 css/bluespot.css 가 단추 자리를 남긴다
  function hideChat(on) {
    document.documentElement.classList.toggle("no-chat", !!on);
  }

  window.BlueSpot = { findReport, rememberTopic, listURL, hideChat, esc, authorOf, bylineHTML, detailURL, viewerURL, listTitle, headTitle, kickerHTML, pairOf, fileName, coverOf, coverHTML, cardHTML };
})();
