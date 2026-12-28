/* Trend Report detail page (report.html?w=2026-W44, data: js/insights-data.js).
   Cover, facts, summary and key points of one report, with "리포트 읽기"
   going on to the PDF viewer (report-view.html), then related reports
   (most shared keywords first) and the previous / next issue. */
(function () {
  const B = window.BlueSpot;
  const $ = (sel) => document.querySelector(sel);
  const esc = B.esc;

  const { list, report, isIndustry, home } = B.findReport(new URLSearchParams(location.search).get("w"));
  const label = isIndustry ? "산업 분석" : "Blue Spot Magazine";
  B.hideChat(isIndustry); // 산업 분석 페이지에는 챗봇 단추를 두지 않는다(고지의 "개별 질의응답을 하지 않습니다"와 맞춤)

  function notFound() {
    $("#rdWeek").textContent = "Blue Spot Magazine";
    $("#rdTitle").textContent = list.length ? "리포트를 찾을 수 없습니다" : "첫 리포트를 준비하고 있습니다";
    $("#rdSummary").textContent = list.length
      ? "주소가 바뀌었거나 삭제된 리포트입니다. 목록에서 다시 찾아 주세요."
      : "매주 발행되는 Blue Spot Magazine 리포트가 곧 이곳에 게시됩니다.";
    $("#rdActions").innerHTML = `<a href="${esc(home)}" class="btn btn-primary">리포트 목록 →</a>`;
    document.querySelector(".rv-back").href = home;
    $("#rdCover").hidden = true;
    document.querySelector(".rd-head").classList.add("is-empty");
  }

  function fillHead() {
    document.title = `${report.title} | Blue Spot | BILAB`;
    $("#rdCover").innerHTML = report.pdf
      ? `<a href="${B.viewerURL(report)}" aria-label="리포트 읽기">${B.coverHTML(report, true)}</a>`
      : report.page
      ? `<a href="${esc(report.page)}" aria-label="지도 열기">${B.coverHTML(report, true)}</a>`
      : B.coverHTML(report, true);
    $("#rdWeek").textContent = label;
    const back = document.querySelector(".rv-back");
    back.href = home;
    if (isIndustry) back.textContent = "← 산업 분석 목록";
    $("#rdTitle").textContent = report.title;

    const facts = [["작성", B.authorOf(report)], ["발행일", report.date], ["분량", report.pages ? `${report.pages}쪽` : ""], ["읽는 시간", report.minutes ? `약 ${report.minutes}분` : ""], ["자료 기준일", report.as_of], ["형식", report.pdf ? "PDF" : report.page ? "웹 페이지" : ""]];
    $("#rdFacts").innerHTML = facts
      .filter((f) => f[1])
      .map((f) => `<div><dt>${f[0]}</dt><dd>${esc(f[1])}</dd></div>`)
      .join("");
    if (report.summary) $("#rdSummary").textContent = report.summary;
    $("#rdTags").innerHTML = (report.tags || []).map((t) => `<span>${esc(t)}</span>`).join("");

    $("#rdActions").innerHTML = report.pdf
      ? `<a href="${B.viewerURL(report)}" class="btn btn-primary">리포트 읽기 →</a>
         <a href="${esc(report.pdf)}" download="${esc(B.fileName(report))}" class="btn btn-outline">PDF 다운로드</a>
         ${pairButton()}
         ${cardnewsButton()}
         <button type="button" class="btn btn-outline" id="rdShare">공유</button>`
      : report.page
      ? `<a href="${esc(report.page)}" class="btn btn-primary">지도 열기 →</a>
         ${pairButton()}
         <button type="button" class="btn btn-outline" id="rdShare">공유</button>`
      : `${cardnewsButton()}<button type="button" class="btn btn-outline" id="rdShare">공유</button>`;
    $("#rdShare").addEventListener("click", share);
  }

  // the other item about the same industry (pair): the map and the PDF report point at each other
  function pairButton() {
    const other = B.pairOf(report, list);
    if (!other) return "";
    // on the item that names the pair, pair_label names the other one; the other side shows this item's list name
    const label = report.pair === other.week ? report.pair_label || B.listTitle(other) : B.listTitle(other);
    return `<a href="${B.detailURL(other)}" class="btn btn-outline">${esc(label)} →</a>`;
  }

  // the same week's card news, opened in the Blue Spot slide viewer
  function cardnewsButton() {
    const has = typeof CARDNEWS_DATA !== "undefined" && CARDNEWS_DATA.some((c) => c.week === report.week);
    return has
      ? `<a href="${esc(B.listURL("cardnews", report.week))}" class="btn btn-outline">카드뉴스로 보기</a>`
      : "";
  }

  function fillPoints() {
    const points = report.highlights || [];
    if (!points.length) return;
    $("#rdPoints").innerHTML = points.map((p) => `<li>${esc(p)}</li>`).join("");
    if (report.pdf)
      $("#rdPointsCta").innerHTML = `<a href="${B.viewerURL(report)}" class="btn btn-primary btn-sm">전체 리포트 읽기 →</a>`;
    $("#rdPointsSection").hidden = false;
  }

  // 산업 분석: a correction (if any), sources, the investment notice and how to ask for corrections
  function fillNotice() {
    const rows = [["정정 안내", report.correction], ["자료", report.sources], ["알려 드립니다", report.notice], ["이용 안내", report.contact]].filter((x) => x[1]);
    if (!rows.length) return;
    $("#rdNotice").innerHTML = rows.map((x) => `<div><dt>${x[0]}</dt><dd>${esc(x[1])}</dd></div>`).join("");
    $("#rdNoticeSection").hidden = false;
  }

  // up to four others: most keywords in common, then the most recent
  function fillRelated() {
    const mine = new Set(report.tags || []);
    const related = list
      .map((r, i) => ({ r, i, score: (r.tags || []).filter((t) => mine.has(t)).length }))
      .filter((x) => x.r !== report)
      .sort((a, b) => b.score - a.score || a.i - b.i)
      .slice(0, 4)
      .map((x) => x.r);
    if (!related.length) return;
    $("#rdRelated").innerHTML = related.map(B.cardHTML).join("");

    // REPORT_DATA is newest first
    const link = (r, label) =>
      r ? `<a class="rv-sib" href="${B.detailURL(r)}"><small>${label}</small><b>${esc(r.title)}</b><span>${esc(r.date)}</span></a>` : "<span></span>";
    // 산업 분석 목록에는 보고서와 지도가 섞여 있어, 같은 종류끼리 앞뒤를 잇는다
    const same = isIndustry ? list.filter((r) => !!r.pdf === !!report.pdf) : list;
    const at = same.indexOf(report);
    $("#rdSiblings").innerHTML = link(same[at + 1], "← 이전 호") + link(same[at - 1], "다음 호 →");
    $("#rdRelatedSection").hidden = false;
  }

  async function share() {
    const data = { title: report.title + " | Blue Spot", url: location.href };
    if (navigator.share) {
      try { await navigator.share(data); } catch (e) { /* closed the share sheet */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(location.href);
      toast("링크를 복사했습니다");
    } catch (e) {
      prompt("이 링크를 복사하세요", location.href);
    }
  }

  let toastTimer;
  function toast(msg) {
    const el = $("#rvToast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 1800);
  }

  document.addEventListener("DOMContentLoaded", () => {
    if (!report) return notFound();
    fillHead();
    fillPoints();
    fillNotice();
    fillRelated();
  });
})();
