/* Lectures 화면. 자료는 js/lectures-data.js에서만 고칩니다. */
(function () {
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = (id) => document.getElementById(id);

  /* 오늘 날짜는 방문자 위치와 상관없이 한국 시간으로 봅니다 */
  const asked = new URLSearchParams(location.search).get("date") || "";
  const today = /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked
    : new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

  function currentTerm() {
    const { spring, fall } = LECTURE_TERMS;
    const md = today.slice(5);
    let year = Number(today.slice(0, 4));
    let season = "spring";
    if (md > fall.end) year += 1;
    else if (md > spring.end) season = "fall";
    return { year, season, running: today >= `${year}-${LECTURE_TERMS[season].start}` };
  }

  const opens = (year, season) => `${year}년 ${Number(LECTURE_TERMS[season].start.slice(0, 2))}월`;
  const cname = (c) => `${esc(c.name)}${c.en ? ` <span class="cname-en" lang="en">(${esc(c.en)})</span>` : ""}`;

  function item(kind, m) {
    const external = /^https?:\/\//i.test(m.file);
    const ext = (m.file.split(/[?#]/)[0].match(/\.(pdf|pptx?|zip)$/i) || [])[1];
    const download = kind !== "games" && !external;
    const action = kind === "games" ? "게임 열기" : download ? "다운로드" : "자료 열기";
    const meta = [ext && ext.toUpperCase().replace("PPTX", "PPT"), m.size, m.note].filter(Boolean).join(" · ");
    return `<li><a href="${esc(m.file)}"${download ? " download" : ' target="_blank" rel="noopener"'}>
      <span class="lm-label">${esc(m.label)}${meta ? `<small>${esc(meta)}</small>` : ""}</span>
      <span class="lm-action">${action}${download ? "" : '<span class="sr-only"> (새 창)</span>'}</span></a></li>`;
  }

  function materials(course) {
    return [["textbook", "교과서"], ["slides", "강의자료"], ["games", "게임"]].map(([kind, title]) => {
      const list = (course[kind] || []).filter((m) => m && m.file);
      const li = list.map((m) => item(kind, m));
      const rest = li.slice(5);
      const body = !li.length ? '<p class="lm-empty">준비 중</p>'
        : `<ul>${li.slice(0, 5).join("")}</ul>` +
          (rest.length ? `<details><summary>나머지 ${rest.length}개 보기</summary><ul>${rest.join("")}</ul></details>` : "");
      return `<div class="lm-row"><h4>${title}</h4><div>${body}</div></div>`;
    }).join("");
  }

  const term = currentTerm();
  const other = term.season === "spring" ? "fall" : "spring";
  const otherYear = term.season === "spring" ? term.year : term.year + 1;
  const of = (season) => COURSES.filter((c) => c.season === season);

  $("term-title").textContent = `${term.year} ${LECTURE_TERMS[term.season].name}`;
  $("term-status").textContent = term.running ? "운영 중" : `${opens(term.year, term.season)} 개강 예정`;
  $("term-status").className = `status-badge ${term.running ? "running" : "closed"}`;
  $("term-courses").innerHTML = of(term.season).map((c) => `
    <article class="lec-course" id="${esc(c.id)}">
      <div class="lec-info">
        <h3>${esc(c.name)}</h3>
        ${c.en ? `<p class="lec-en" lang="en">${esc(c.en)}</p>` : ""}
        <p>${esc(c.desc)}</p>
        <p class="lec-meta"><span class="level-badge">${esc(c.level)}</span> ${esc(c.since)}부터</p>
      </div>
      <div class="lec-materials">${materials(c)}</div>
    </article>`).join("");

  const otherName = LECTURE_TERMS[other].name;
  $("other-title").textContent = `${otherName} 과목`;
  $("other-note").textContent = `${otherName}에만 열리는 과목입니다. 다음 개강은 ${opens(otherYear, other)}입니다.`;
  $("other-courses").innerHTML = of(other).map((c) => `
    <article id="${esc(c.id)}">
      <h3>${esc(c.name)}</h3>
      ${c.en ? `<p class="lec-en" lang="en">${esc(c.en)}</p>` : ""}
      <p>${esc(c.desc)}</p>
      <p class="lec-meta"><span class="level-badge">${esc(c.level)}</span> ${esc(c.since)}부터</p>
    </article>`).join("");

  $("past-courses").innerHTML = PAST_COURSES.map((c) => `
    <tr>
      <td class="cname">${cname(c)}${c.at ? `<br><small class="cname-en" lang="en">@ ${esc(c.at)}</small>` : ""}</td>
      <td><span class="level-badge">${esc(c.level)}</span></td>
      <td class="sem">${esc(c.period)}</td>
    </tr>`).join("");
})();
