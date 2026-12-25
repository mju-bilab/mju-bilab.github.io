/* Our Lab 활동 목록. 자료는 data/activity.json이고, activity-admin.html에서 고칩니다. */
(function () {
  const list = document.getElementById("activityList");
  const cover = document.getElementById("activityCover");
  const tabs = document.getElementById("activityTabs");
  const box = document.getElementById("photoBox");
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  /* 2026-12-03 ~ 2026-12-04 → 2026.12.03 - 12.04 */
  function dateText(a) {
    const from = a.start.replace(/-/g, ".");
    if (!a.end || a.end === a.start) return from;
    const to = a.end.replace(/-/g, ".");
    return `${from} - ${to.slice(0, 4) === from.slice(0, 4) ? to.slice(5) : to}`;
  }
  /* 관리 페이지가 사진마다 작은 그림(이름-s.jpg)을 함께 만들고, 파일 이름 끝에 크기(-2400x1600)를 적습니다.
     크기를 미리 알면 사진이 뜨는 동안 화면이 밀리지 않습니다 */
  const SMALL = 1280;
  const small = (src) => src.replace(/\.jpg$/, "-s.jpg");
  function photo(a, i, cls, sizes) {
    const src = a.photos[i];
    const m = src.match(/-(\d+)x(\d+)\.jpg$/);
    const w = m ? Number(m[1]) : 3, h = m ? Number(m[2]) : 2;
    const smallW = Math.round(w * Math.min(1, SMALL / Math.max(w, h)));
    const set = m && sizes ? ` srcset="${esc(small(src))} ${smallW}w, ${esc(src)} ${w}w" sizes="${sizes}"` : "";
    return `<button type="button" class="${cls}" style="--r:${(w / h).toFixed(4)}${m ? `;--w:${w}px` : ""}" data-act="${esc(a.id)}" data-i="${i}" aria-label="${esc(a.title)} 사진 ${i + 1} 크게 보기">
      <img src="${esc(small(src))}"${set} data-full="${esc(src)}" alt="" loading="lazy"></button>`;
  }
  const people = (a) => (a.people || []).length ? `<p class="act-who">${a.people.map(esc).join(", ")}</p>` : "";

  /* 사진이 있는 활동: 첫 사진을 크게, 나머지는 옆으로 넘겨 봅니다 */
  const albumHTML = (a) => `
    <article class="act-album" data-kind="${esc(a.kind)}">
      ${photo(a, 0, "act-lead", "(max-width:1136px) 94vw, 1080px")}
      <div class="act-text"><p class="act-date">${esc(dateText(a))}</p><h3>${esc(a.title)}</h3>${people(a)}</div>
      ${a.photos.length > 1 ? `<div class="act-strip">${a.photos.slice(1).map((_, i) => photo(a, i + 1, "")).join("")}</div>` : ""}
    </article>`;
  /* 사진이 없는 활동: 짧은 목록 */
  const itemHTML = (a) => `
    <li class="act-item"><p class="act-date">${esc(dateText(a))}</p><div><h4>${esc(a.title)}</h4>${people(a)}</div></li>`;

  function render(data) {
    const items = [...data.items].sort((a, b) => b.start.localeCompare(a.start));
    const has = (a) => (a.photos || []).length > 0;
    const albums = items.filter(has);
    const groups = data.kinds
      .map((k) => ({ ...k, items: items.filter((a) => a.kind === k.id) }))
      .filter((g) => g.items.length);

    /* 관리 페이지에서 표지로 고른 사진. 고르지 않았으면 나오지 않습니다 */
    const top = data.cover && albums.find((a) => a.photos.includes(data.cover));
    if (top) {
      cover.innerHTML = photo(top, top.photos.indexOf(data.cover), "act-cover", "100vw").replace(' loading="lazy"', "")
        + `<p>${esc(top.title)}, ${esc(dateText(top))}</p>`;
      cover.hidden = false;
    }

    list.innerHTML = albums.map(albumHTML).join("") + groups.map((g) => {
      const rest = g.items.filter((a) => !has(a));
      return rest.length ? `
      <section class="act-group" data-kind="${esc(g.id)}" aria-labelledby="kind-${esc(g.id)}">
        <h3 id="kind-${esc(g.id)}">${esc(g.name)} <span>${rest.length < g.items.length ? "사진 없는 활동 " : ""}${rest.length}건</span></h3>
        <ol>${rest.map(itemHTML).join("")}</ol>
      </section>` : "";
    }).join("");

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
      list.querySelectorAll("[data-kind]").forEach((s) => { s.hidden = kind !== "all" && s.dataset.kind !== kind; });
    }
    tabs.addEventListener("click", (e) => {
      const b = e.target.closest("button");
      if (!b) return;
      pick(b.dataset.kind);
      history.replaceState(null, "", b.dataset.kind === "all" ? location.pathname : "#" + b.dataset.kind);
    });
    window.addEventListener("hashchange", () => pick(location.hash.slice(1)));
    pick(location.hash.slice(1));

    [list, cover].forEach((el) => {
      /* 작은 그림이 없으면 원본을 보여 줍니다 */
      el.addEventListener("error", (e) => {
        const full = e.target.dataset && e.target.dataset.full;
        if (!full || e.target.getAttribute("src") === full) return;
        e.target.removeAttribute("srcset");
        e.target.src = full;
      }, true);
    });

    /* 큰 사진은 화면에 들어올 때 부드럽게 나타납니다 */
    if ("IntersectionObserver" in window && !matchMedia("(prefers-reduced-motion:reduce)").matches) {
      const io = new IntersectionObserver((es) => es.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.remove("wait"); io.unobserve(e.target); }
      }), { rootMargin: "0px 0px -6% 0px" });
      list.querySelectorAll(".act-lead").forEach((b) => { b.classList.add("wait"); io.observe(b); });
    }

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
    list.parentElement.parentElement.addEventListener("click", (e) => {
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
