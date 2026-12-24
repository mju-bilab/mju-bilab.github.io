/* Page-specific rendering: activity gallery, alumni table, publication and
   member tabs. The home and join pages are drawn by js/home.js. */
(function () {
  // Stable colour index for a person's name. Position-based colouring
  // (nth-child) gave the same student a different colour on every card, so
  // the colour carried no information; hashing the name fixes it in place.
  function chipIndex(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 100000;
    return h % 5;
  }

  function peopleHTML(names) {
    return names
      .map((p) => `<span data-chip="${chipIndex(p)}">${p}</span>`)
      .join("");
  }

  // Until real photos land, the thumbnail carries the one thing we do know
  // about an entry — what kind of event it was. Ten identical grey boxes
  // told the reader nothing. An entry with a `photo` still wins.
  const KIND_ICONS = {
    conference:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v10H4z"/><path d="M9 19h6"/><path d="M12 15v4"/></svg>',
    commencement:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 8l10-4 10 4-10 4z"/><path d="M6 10v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5"/></svg>',
    seminar:
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v11H8l-5 4z"/><path d="M8 10h8"/></svg>',
  };
  const KIND_LABELS = {
    conference: "Conference",
    commencement: "Commencement",
    seminar: "Seminar",
    etc: "Activity",
  };

  function activityKind(a) {
    if (a.kind) return a.kind;
    const t = a.title;
    if (/학위수여식|졸업/.test(t)) return "commencement";
    if (/세미나|Seminar/i.test(t)) return "seminar";
    if (/학술대회|Conference|Association|Symposium/i.test(t)) return "conference";
    return "etc";
  }

  function renderActivity(elId) {
    const el = document.getElementById(elId);
    if (!el || typeof ACTIVITY_DATA === "undefined") return;
    el.innerHTML = ACTIVITY_DATA.map((a) => {
      const kind = activityKind(a);
      const year = a.date.split(" ")[0].slice(0, 4);
      const thumb = a.photo
        ? `<img src="${a.photo}" alt="${a.title}">`
        : `<span class="thumb-kind">${KIND_ICONS[kind] || ""}
             <b>${KIND_LABELS[kind]}</b><i>${year}</i></span>`;
      return `
      <div class="gallery-card">
        <div class="gallery-thumb" data-kind="${kind}">${thumb}</div>
        <div class="gallery-body">
          <time>${a.date}</time>
          <h4>${a.title}</h4>
          <div class="people">${peopleHTML(a.people)}</div>
        </div>
      </div>`;
    }).join("");
  }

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
    renderActivity("activityGrid");
    renderAlumniTable("alumniTableBody");
    renderMemberCount();
    initTabGroups(".pub-tabs", "data-pub-group");
    initTabGroups(".member-tabs", "data-member-group");
    initPubStats();
  });
})();
