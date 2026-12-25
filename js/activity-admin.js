/* 활동 사진 관리. GitHub API로 data/activity.json과 사진을 커밋 하나로 묶어 올립니다.
   토큰은 이 파일의 변수에만 두고 저장소, 쿠키, 주소 어디에도 남기지 않습니다. */
(function () {
  "use strict";
  /* 다른 페이지 안에 끼워 넣은 채로는 쓰지 못하게 합니다 */
  if (window.top !== window.self) { document.body.textContent = "이 페이지는 새 창에서 열어 주세요."; return; }

  const REPO = "mju-bilab/mju-bilab.github.io";
  const BRANCH = "main";
  const DATA = "data/activity.json";
  const DIR = "images/activity/";
  const MAX_FILES = 20;
  const BIG = 2400, SMALL = 1280;   // 사진 긴 쪽(px). SMALL은 js/activity.js와 같아야 합니다

  const $ = (id) => document.getElementById(id);
  let token = "";
  let data = null;      // activity.json 내용
  let dataSha = "";     // 불러온 때의 파일 지문. 저장 직전에 다시 비교합니다
  let head = "";
  let photos = [];      // { path } 이미 올린 사진, { big, small, w, h, url } 새 사진. cover는 표지로 고른 사진
  let dirty = false;
  let busy = false;

  function say(text, bad) {
    $("status").textContent = text;
    $("status").toggleAttribute("data-bad", !!bad);
  }
  function setBusy(on) {
    busy = on;
    document.querySelectorAll("button, select, input").forEach((el) => { el.disabled = on; });
    if (!on && data) drawPhotos();
  }

  async function api(path, options = {}) {
    let res;
    try {
      res = await fetch(`https://api.github.com/repos/${REPO}${path}`, {
        method: options.method || "GET",
        cache: "no-store",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
        body: options.body && JSON.stringify(options.body),
      });
    } catch (e) {
      throw Object.assign(new Error("GitHub에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요."), { offline: true });
    }
    if (res.ok) return res.json();
    if (res.status === 401) throw Object.assign(new Error("토큰이 맞지 않거나 기간이 끝났습니다. 새 토큰을 넣어 주세요."), { login: true });
    const why = ((await res.json().catch(() => ({}))).message || "");
    if (res.status === 429 || (res.status === 403 && /rate limit/i.test(why))) throw new Error("짧은 시간에 너무 많이 올려 GitHub가 잠시 막았습니다. 적은 내용은 그대로 두고 몇 분 뒤 다시 저장해 주세요.");
    if (res.status === 404 && path.startsWith(`/contents/${DATA}`)) throw new Error("저장소에 활동 기록 파일(data/activity.json)이 없습니다. 토큰 문제가 아니라 활동 페이지가 아직 게시되지 않은 상태입니다.");
    if (res.status === 403 || res.status === 404) throw new Error("이 토큰에는 권한이 없습니다. 저장소 선택과 Contents 권한(Read and write)을 확인해 주세요.");
    if (res.status === 409 || res.status === 422) throw new Error("저장하는 사이에 홈페이지가 바뀌었습니다. 저장을 다시 눌러 주세요.");
    throw new Error(`GitHub 오류입니다 (${res.status}). 잠시 뒤 다시 해 주세요.`);
  }

  function fromBase64(b64) {
    const bytes = Uint8Array.from(atob(b64.replace(/\s/g, "")), (c) => c.charCodeAt(0));
    return new TextDecoder().decode(bytes);
  }
  function toBase64(blob) {
    return new Promise((ok, no) => {
      const r = new FileReader();
      r.onload = () => ok(r.result.slice(r.result.indexOf(",") + 1));
      r.onerror = () => no(new Error("사진을 읽지 못했습니다."));
      r.readAsDataURL(blob);
    });
  }

  async function loadLatest() {
    const ref = await api(`/git/ref/heads/${BRANCH}`);
    const file = await api(`/contents/${DATA}?ref=${ref.object.sha}`);
    return { head: ref.object.sha, sha: file.sha, json: JSON.parse(fromBase64(file.content)) };
  }

  /* ---------- 화면 ---------- */
  const option = (value, text) => { const o = document.createElement("option"); o.value = value; o.textContent = text; return o; };

  function openEditor(id) {
    $("pick").replaceChildren(option("", "+ 새 활동 추가"),
      ...[...data.items].sort((a, b) => b.start.localeCompare(a.start)).map((a) =>
        option(a.id, `${a.start.replace(/-/g, ".")}  ${a.title}${(a.photos || []).length ? ` (사진 ${a.photos.length})` : ""}`)));
    $("kind").replaceChildren(...data.kinds.map((k) => option(k.id, k.name)));
    $("pick").value = id || "";
    fill();
  }
  const current = () => data.items.find((a) => a.id === $("pick").value);

  function fill() {
    photos.forEach((p) => p.url && URL.revokeObjectURL(p.url));
    const a = current() || { kind: data.kinds[0].id, start: "", end: "", title: "", people: [], photos: [] };
    $("kind").value = a.kind;
    $("start").value = a.start;
    $("end").value = a.end || "";
    $("title").value = a.title;
    $("people").value = (a.people || []).join(", ");
    photos = (a.photos || []).map((path) => ({ path, cover: path === data.cover }));
    $("remove").hidden = !current();
    $("pick").dataset.last = $("pick").value;
    dirty = false;
    drawPhotos();
  }

  function drawPhotos() {
    $("photos").replaceChildren(...photos.map((p, i) => {
      const li = document.createElement("li");
      const img = document.createElement("img");
      /* 방금 올린 사진은 홈페이지에 나오기 전이라 저장소에서 바로 읽습니다 */
      img.src = p.url || `https://raw.githubusercontent.com/${REPO}/${head}/${p.path.replace(/\.jpg$/, "-s.jpg")}`;
      img.alt = `사진 ${i + 1}${p.url ? " (저장 전)" : ""}`;
      const bar = document.createElement("div");
      const button = (text, label, off, run, at = i) => {
        const b = document.createElement("button");
        b.type = "button"; b.textContent = text; b.disabled = off;
        b.setAttribute("aria-label", `사진 ${i + 1} ${label}`);
        b.addEventListener("click", () => {
          run();
          dirty = true;
          drawPhotos();
          /* 다시 그린 뒤에도 키보드 위치가 그 사진에 남게 합니다 */
          const li = $("photos").children[Math.min(at, photos.length - 1)];
          const same = li && [...li.querySelectorAll("button:not(:disabled)")];
          (li ? same.find((x) => x.textContent === text) || same[0] : $("files")).focus();
        });
        return b;
      };
      bar.append(
        button("앞으로", "앞으로 옮기기", i === 0, () => { photos.splice(i - 1, 0, photos.splice(i, 1)[0]); }, i - 1),
        button("표지", "표지로 쓰기", false, () => { const on = !p.cover; photos.forEach((x) => { x.cover = false; }); p.cover = on; }),
        button("빼기", "빼기", false, () => { if (p.url) URL.revokeObjectURL(p.url); photos.splice(i, 1); }));
      bar.children[1].setAttribute("aria-pressed", String(!!p.cover));
      li.append(img, bar);
      return li;
    }));
  }

  /* ---------- 사진 줄이기 ----------
     캔버스에 다시 그려서 저장하므로 촬영 위치, 기기 정보가 함께 지워집니다 */
  async function shrink(source, side, quality) {
    const k = Math.min(1, side / Math.max(source.width, source.height));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(source.width * k));
    c.height = Math.max(1, Math.round(source.height * k));
    const g = c.getContext("2d");
    g.fillStyle = "#fff";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingQuality = "high";
    g.drawImage(source, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, "image/jpeg", quality));
    if (!blob) throw new Error("사진을 줄이지 못했습니다.");
    return { blob, w: c.width, h: c.height };
  }
  async function addFiles(files) {
    if (busy || !files.length) return;
    const room = Math.max(0, MAX_FILES - photos.filter((p) => p.url).length);
    const chosen = files.slice(0, room);
    const failed = [];
    setBusy(true);
    for (const [i, f] of chosen.entries()) {
      say(`사진 준비 중 ${i + 1}/${chosen.length}`);
      try {
        const bmp = await createImageBitmap(f, { imageOrientation: "from-image" });
        const big = await shrink(bmp, BIG, 0.82);
        const small = (await shrink(bmp, SMALL, 0.8)).blob;
        bmp.close();
        photos.push({ big: big.blob, w: big.w, h: big.h, small, url: URL.createObjectURL(small) });
        dirty = true;
      } catch (e) { failed.push(f.name); }
    }
    setBusy(false);
    const notes = [];
    if (failed.length) notes.push(`읽지 못한 파일: ${failed.join(", ")}. JPG나 PNG로 바꿔 다시 골라 주세요 (아이폰 HEIC 사진은 PC에서 열리지 않을 수 있습니다).`);
    if (files.length > room) notes.push(`한 번에 ${MAX_FILES}장까지 올릴 수 있어 ${files.length - room}장은 뺐습니다. 저장한 뒤 이어서 올려 주세요.`);
    say(notes.join(" ") || "사진을 넣었습니다. 저장을 눌러야 홈페이지에 올라갑니다.", notes.length > 0);
  }

  /* ---------- 저장 ---------- */
  async function commit(change, message) {
    const latest = await loadLatest();
    if (latest.sha !== dataSha) throw new Error("다른 곳에서 활동 기록을 먼저 바꿨습니다. 적은 내용을 따로 복사해 두고 페이지를 새로 고친 뒤 다시 저장해 주세요. 사진은 다시 골라야 합니다.");
    const next = JSON.parse(JSON.stringify(latest.json));
    let tree = await change(next);
    if (tree.some((t) => t.sha === null)) {
      /* 이미 없는 파일을 지우라고 하면 GitHub가 저장 전체를 거절합니다 */
      const all = await api(`/git/trees/${latest.head}?recursive=1`);
      const there = new Set(all.tree.map((t) => t.path));
      tree = tree.filter((t, i) => t.sha !== null || (there.has(t.path) && tree.findIndex((u) => u.path === t.path) === i));
    }
    const json = await api("/git/blobs", { method: "POST", body: { content: JSON.stringify(next, null, 2) + "\n", encoding: "utf-8" } });
    tree.push({ path: DATA, mode: "100644", type: "blob", sha: json.sha });
    const base = await api(`/git/commits/${latest.head}`);
    const newTree = await api("/git/trees", { method: "POST", body: { base_tree: base.tree.sha, tree } });
    const made = await api("/git/commits", { method: "POST", body: { message, tree: newTree.sha, parents: [latest.head] } });
    try {
      await api(`/git/refs/heads/${BRANCH}`, { method: "PATCH", body: { sha: made.sha, force: false } });
    } catch (e) {
      /* 저장은 됐는데 답만 받지 못했을 수 있어 한 번 더 확인합니다 */
      if (!e.offline) throw e;
      const now = await api(`/git/ref/heads/${BRANCH}`).catch(() => null);
      if (!now) throw new Error("저장됐는지 확인하지 못했습니다. 다시 저장하기 전에 활동 페이지에 나왔는지 먼저 봐 주세요.");
      if (now.object.sha !== made.sha) throw e;
    }
    data = next;
    head = made.sha;
    dataSha = json.sha;
  }
  /* 이 활동의 사진이 표지였으면 표지를 비웁니다. 다른 활동의 표지는 그대로 둡니다 */
  const dropCover = (next, old) => { if (old && (old.photos || []).includes(next.cover)) delete next.cover; };
  /* 사진 한 장은 파일 둘(원본, 작은 그림)입니다. 이 폴더 밖의 파일은 지우지 않습니다 */
  const removal = (paths) => paths.filter((p) => p.startsWith(DIR) && !p.includes("..")).flatMap((p) =>
    [p, p.replace(/\.jpg$/, "-s.jpg")].map((path) => ({ path, mode: "100644", type: "blob", sha: null })));

  async function run(work, done) {
    if (busy) return;
    setBusy(true);
    try { await work(); setBusy(false); done(); }
    catch (e) {
      setBusy(false);
      if (e.login) { $("login").hidden = false; $("token").focus(); }
      say(e.message + (e.login && data ? " 적은 내용과 사진은 그대로 있습니다. 연결한 뒤 다시 저장해 주세요." : ""), true);
    }
  }

  $("loginForm").addEventListener("submit", (e) => {
    e.preventDefault();
    token = $("token").value.trim();
    say("연결하는 중입니다.");
    run(async () => {
      if (!/^[\w-]+$/.test(token)) throw new Error("토큰 형식이 맞지 않습니다. 앞뒤 글자까지 그대로 복사했는지 확인해 주세요.");
      const latest = await loadLatest();
      if (data) return;   // 고치던 중 토큰만 다시 넣은 경우. 불러온 때의 지문을 그대로 둡니다
      data = latest.json; dataSha = latest.sha; head = latest.head;
    }, () => {
      $("token").value = "";
      $("login").hidden = true;
      if (!$("editor").hidden) return say("다시 연결했습니다. 저장을 눌러 주세요.");
      $("editor").hidden = false;
      openEditor("");
      say("");
    });
  });

  $("pick").addEventListener("change", () => {
    if (dirty && !confirm("저장하지 않은 내용이 있습니다. 버리고 다른 활동을 열까요?")) {
      $("pick").value = $("pick").dataset.last;
      return;
    }
    fill();
    say("");
  });
  $("form").addEventListener("input", (e) => { if (e.target.id !== "files") dirty = true; });
  $("files").addEventListener("change", (e) => { const f = [...e.target.files]; e.target.value = ""; addFiles(f); });
  $("drop").addEventListener("dragover", (e) => { e.preventDefault(); $("drop").classList.add("over"); });
  $("drop").addEventListener("dragleave", () => $("drop").classList.remove("over"));
  $("drop").addEventListener("drop", (e) => {
    e.preventDefault();
    $("drop").classList.remove("over");
    addFiles([...e.dataTransfer.files]);
  });
  /* 상자 밖에 떨어뜨려도 브라우저가 사진 파일을 열지 않게 합니다 */
  ["dragover", "drop"].forEach((t) => window.addEventListener(t, (e) => e.preventDefault()));
  window.addEventListener("beforeunload", (e) => { if (dirty || busy) e.preventDefault(); });

  $("form").addEventListener("submit", (e) => {
    e.preventDefault();
    const old = current();
    const stamp = Date.now().toString(36);
    const item = {
      id: old ? old.id : `${$("start").value.replace(/-/g, "")}-${stamp}`,
      kind: $("kind").value,
      start: $("start").value,
      ...($("end").value && $("end").value !== $("start").value ? { end: $("end").value } : {}),
      title: $("title").value.trim(),
      people: $("people").value.split(",").map((s) => s.trim()).filter(Boolean),
    };
    if (!item.title) return say("활동 이름을 적어 주세요.", true);
    if (item.end && item.end < item.start) return say("종료일이 시작일보다 빠릅니다.", true);
    run(async () => {
      await commit(async (next) => {
        const tree = [];
        const paths = [];
        const fresh = photos.filter((p) => p.url).length;
        let n = 0;
        for (const p of photos) {
          if (p.path) { paths.push(p.path); continue; }
          n += 1;
          say(`사진 올리는 중 ${n}/${fresh}. 창을 닫지 마세요.`);
          const path = `${DIR}${item.id}/${stamp}-${n}-${p.w}x${p.h}.jpg`;
          for (const [name, blob] of [[path, p.big], [path.replace(/\.jpg$/, "-s.jpg"), p.small]]) {
            const made = await api("/git/blobs", { method: "POST", body: { content: await toBase64(blob), encoding: "base64" } });
            tree.push({ path: name, mode: "100644", type: "blob", sha: made.sha });
          }
          paths.push(path);
        }
        const top = photos.findIndex((p) => p.cover);
        if (top >= 0) next.cover = paths[top];
        else dropCover(next, old);
        say("저장하는 중입니다.");
        item.photos = paths;
        const at = next.items.findIndex((a) => a.id === item.id);
        if (at < 0) next.items.unshift(item); else next.items[at] = item;
        return tree.concat(removal(old ? (old.photos || []).filter((p) => !paths.includes(p)) : []));
      }, `활동 ${old ? "수정" : "추가"}: ${item.title}`);
    }, () => {
      openEditor(item.id);
      say("저장했습니다. 1~3분 뒤 활동 페이지에 나옵니다.");
    });
  });

  $("remove").addEventListener("click", () => {
    const old = current();
    if (!old || !confirm(`"${old.title}" 활동과 사진 ${(old.photos || []).length}장을 홈페이지에서 지울까요?\n\n화면에서는 사라지지만 GitHub의 변경 기록에는 남습니다.`)) return;
    say("지우는 중입니다.");
    run(() => commit(async (next) => {
      next.items = next.items.filter((a) => a.id !== old.id);
      dropCover(next, old);
      return removal(old.photos || []);
    }, `활동 삭제: ${old.title}`), () => {
      openEditor("");
      say("지웠습니다. 1~3분 뒤 활동 페이지에서 빠집니다.");
    });
  });
})();
