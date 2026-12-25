/* Our Lab 활동 목록. 자료는 data/activity.json이고, activity-admin.html에서 고칩니다. */
(function () {
  const list = document.getElementById("activityList");
  const tabs = document.getElementById("activityTabs");
  const box = document.getElementById("photoBox");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* 같은 사람은 늘 같은 색이 되도록 이름으로 색을 정합니다 */
  function chipIndex(name) {
    let h = 0;
    for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 100000;
    return h % 5;
  }
  /* 2026-12-03 ~ 2026-12-04 → 2026.12.03 - 12.04 */
  function dateText(a) {
    const from = a.start.replace(/-/g, ".");
    if (!a.end || a.end === a.start) return from;
    const to = a.end.replace(/-/g, ".");
    return `${from} - ${to.slice(0, 4) === from.slice(0, 4) ? to.slice(5) : to}`;
  }
  /* 관리 페이지가 사진마다 작은 그림(이름-s.jpg)을 함께 만듭니다 */
  const small = (src) => src.replace(/\.jpg$/, "-s.jpg");

  const SHOWN = 4;
  function photosHTML(a) {
    const photos = a.photos || [];
    if (!photos.length) return "";
    return `<div class="act-photos">${photos.slice(0, SHOWN).map((src, i) => {
      const more = i === SHOWN - 1 ? photos.length - SHOWN : 0;
      return `<button type="button" data-act="${esc(a.id)}" data-i="${i}" aria-label="${esc(a.title)} 사진 ${i + 1} 크게 보기${more ? `, ${more}장 더 있음` : ""}">
        <img src="${esc(small(src))}" data-full="${esc(src)}" alt="" width="640" height="480" loading="lazy">${more ? `<span>+${more}</span>` : ""}</button>`;
    }).join("")}</div>`;
  }
  const itemHTML = (a) => `
    <li class="act-item">
      <p class="act-date">${esc(dateText(a))}</p>
      <div>
        <h4>${esc(a.title)}</h4>
        ${(a.people || []).length ? `<div class="people">${a.people.map((p) => `<span data-chip="${chipIndex(p)}">${esc(p)}</span>`).join("")}</div>` : ""}
        ${photosHTML(a)}
      </div>
    </li>`;

  function render(data) {
    const items = [...data.items].sort((a, b) => b.start.localeCompare(a.start));
    const groups = data.kinds
      .map((k) => ({ ...k, items: items.filter((a) => a.kind === k.id) }))
      .filter((g) => g.items.length);

    list.innerHTML = groups.map((g) => `
      <section class="act-group" data-kind="${esc(g.id)}" aria-labelledby="kind-${esc(g.id)}">
        <h3 id="kind-${esc(g.id)}">${esc(g.name)} <span>${g.items.length}건</span></h3>
        <ol>${g.items.map(itemHTML).join("")}</ol>
      </section>`).join("");

    tabs.innerHTML = [{ id: "all", name: "전체", items }, ...groups].map((g) =>
      `<button type="button" class="pub-tab" data-kind="${esc(g.id)}">${esc(g.name)} ${g.items.length}</button>`).join("");
    tabs.hidden = groups.length < 2;

    /* 주소 끝에 #conference처럼 붙이면 그 분류만 보입니다 */
    function pick(kind) {
      if (!groups.some((g) => g.id === kind)) kind = "all";
      tabs.querySelectorAll("button").forEach((b) => {
        b.classList.toggle("active", b.dataset.kind === kind);
        b.setAttribute("aria-pressed", String(b.dataset.kind === kind));
      });
      list.querySelectorAll(".act-group").forEach((s) => { s.hidden = kind !== "all" && s.dataset.kind !== kind; });
    }
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      pick(b.dataset.kind);
      history.replaceState(null, "", b.dataset.kind === "all" ? location.pathname : "#" + b.dataset.kind);
    });
    window.addEventListener("hashchange", () => pick(location.hash.slice(1)));
    pick(location.hash.slice(1));

    /* 작은 그림이 없으면 원본을 보여 줍니다 */
    list.addEventListener("error", (e) => {
      const full = e.target.dataset && e.target.dataset.full;
      if (full && !e.target.src.endsWith(full)) e.target.src = full;
    }, true);

    initPhotoBox(items);
  }

  function initPhotoBox(items) {
    const img = box.querySelector("img");
    const text = box.querySelector(".pb-text");
    const prev = box.querySelector("[data-step='-1']");
    const next = box.querySelector("[data-step='1']");
    let act, at;
    function show(i) {
      const n = act.photos.length;
      at = (i + n) % n;
      img.src = act.photos[at];
      img.alt = `${act.title} 사진 ${at + 1}`;
      text.textContent = `${act.title} · ${dateText(act)}${n > 1 ? ` · ${at + 1}/${n}` : ""}`;
      prev.hidden = next.hidden = n < 2;
    }
    list.addEventListener("click", (e) => {
      const b = e.target.closest("[data-act]");
      if (!b) return;
      act = items.find((a) => a.id === b.dataset.act);
      show(Number(b.dataset.i));
      box.showModal();
    });
    box.addEventListener("click", (e) => {
      const step = e.target.closest("[data-step]");
      if (step) show(at + Number(step.dataset.step));
      else if (e.target === box || e.target.closest("[data-close]")) box.close();
    });
    box.addEventListener("keydown", (e) => {
      if (act.photos.length < 2) return;
      if (e.key === "ArrowLeft") show(at - 1);
      if (e.key === "ArrowRight") show(at + 1);
    });
    box.addEventListener("close", () => img.removeAttribute("src"));
  }

  fetch("data/activity.json", { cache: "no-cache" })
    .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(render)
    .catch(() => { list.innerHTML = '<p>활동 기록을 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.</p>'; });
})();
