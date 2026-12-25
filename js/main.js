/* Page-specific rendering: alumni table, publication and
   member tabs. The home and join pages are drawn by js/home.js. */
(function () {
  function renderAlumniTable(elId) {
    const el = document.getElementById(elId);
    if (!el || typeof ALUMNI_DATA === "undefined") return;
    el.innerHTML = ALUMNI_DATA.map(
      (a) => `
      <tr>
        <td class="name">${a.name}</td>
        <td class="dest">${a.dest}</td>
        <td class="period">${a.period}</td>
      </tr>`
    ).join("");
  }

  // Counts the person cards actually on the page rather than trusting a
  // hand-typed number in the headline, which drifts every time someone joins.
  function renderMemberCount() {
    const el = document.getElementById("memberCount");
    if (!el) return;
    const n = document.querySelectorAll('[data-member-group="members"] .person-card').length;
    if (n) el.textContent = String(n);
  }

  // Publication counts are never hand-typed: publications.html's own
  // .pub-item markup is the source of truth (see js/pub-counts.js).
  // On publications.html it fills the pagehero summary line and each
  // group's item-count label.
  async function initPubStats() {
    if (typeof window.getPubCounts !== "function") return;
    const counts = await window.getPubCounts();
    if (!counts) return;

    const summary = document.getElementById("pubSummary");
    if (summary) {
      summary.textContent = `국제저널 ${counts.refereed}편 · 진행중 연구 ${counts.wip}건 · 학술대회 발표 ${counts.conf}건`;
    }
    const refereedCount = document.getElementById("refereedCount");
    if (refereedCount) refereedCount.textContent = counts.refereed + "편";
    const wipCount = document.getElementById("wipCount");
    if (wipCount) wipCount.textContent = counts.wip + "건";
    const confCount = document.getElementById("confCount");
    if (confCount) confCount.textContent = counts.conf + "건";
  }

  // Generic pill-tab filter: clicking a button with data-target="X" shows
  // only the sibling elements whose `groupAttr` equals X (or all, for
  // data-target="all"). Reused for Publications (data-pub-group) and
  // Members (data-member-group) — each page only has one of the two.
  function initTabGroups(barSelector, groupAttr) {
    const bar = document.querySelector(barSelector);
    if (!bar) return;
    const tabs = bar.querySelectorAll(".pub-tab");
    const groups = document.querySelectorAll(`[${groupAttr}]`);
    function activate(tab) {
      tabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.getAttribute("data-target");
      groups.forEach((g) => {
        g.style.display =
          target === "all" || g.getAttribute(groupAttr) === target ? "" : "none";
      });
    }
    tabs.forEach((tab) => tab.addEventListener("click", () => activate(tab)));

    // Deep-link support, e.g. members.html#alumni opens straight to that tab.
    // Listens for later hash changes too, so the footer's People links
    // switch tabs even when clicked from this same page.
    const fromHash = () => {
      const hashTab = [...tabs].find((t) => t.getAttribute("data-target") === location.hash.slice(1));
      if (hashTab) activate(hashTab);
    };
    window.addEventListener("hashchange", fromHash);
    fromHash();
  }

  document.addEventListener("DOMContentLoaded", () => {
    renderAlumniTable("alumniTableBody");
    renderMemberCount();
    initTabGroups(".pub-tabs", "data-pub-group");
    initTabGroups(".member-tabs", "data-member-group");
    initPubStats();
  });
})();
