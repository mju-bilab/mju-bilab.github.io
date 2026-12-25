/* Our Lab 활동 사진첩: 연도 → 행사 → 사진. 자료는 data/activity.json이고 activity-admin.html에서 고칩니다.
   이 파일을 고친 뒤 tools/activity에서 npm run build를 실행하면 js/activity.js와 css/activity.css가 만들어집니다 */
import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import "./activity.css";

const HOME = { level: "years", d: 0 };
const calm = matchMedia("(prefers-reduced-motion:reduce)");

const Icon = ({ d }) => <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;
const LEFT = "M15 5l-7 7 7 7", RIGHT = "M9 5l7 7-7 7";

/* 닫기나 뒤로 단추를 연달아 눌러도 한 단계만 돌아갑니다. 화면이 바뀌면 다시 받고, 바뀌지 않아도 1초 뒤에는 받습니다 */
let leaving = -Infinity;
function goBack() {
  if (performance.now() - leaving < 1000) return;
  leaving = performance.now();
  history.back();
}

const yearOf = (a) => a.start.slice(0, 4);
const day = (s) => `${+s.slice(5, 7)}월 ${+s.slice(8)}일`;
const dates = (a) => a.end && a.end !== a.start
  ? `${day(a.start)} - ${a.end.slice(5, 7) === a.start.slice(5, 7) ? `${+a.end.slice(8)}일` : day(a.end)}` : day(a.start);

/* 관리 페이지가 사진마다 작은 그림(이름-s.jpg)을 함께 만들고, 파일 이름 끝에 크기(-2400x1600)를 적습니다 */
function photo(path) {
  const m = path.match(/-(\d+)x(\d+)\.jpg$/);
  return { full: path, src: path.replace(/\.jpg$/, "-s.jpg"), r: m ? m[1] / m[2] : 1.5, w: m ? +m[1] : 1600, sized: !!m };
}
/* 작은 그림이 없으면 원본을 보여 줍니다 */
const Img = ({ p, ...rest }) => <img src={p.src} alt="" loading="lazy" onError={(e) => { if (e.currentTarget.getAttribute("src") !== p.full) e.currentTarget.src = p.full; }} {...rest} />;

function load(data) {
  const items = data.items.map((a) => {
    const ph = (a.photos || []).map(photo);
    /* 관리 페이지에서 표지로 고른 사진이 있으면 그 활동과 연도의 카드에 씁니다 */
    return { ...a, ph, cover: ph.find((p) => p.full === data.cover) || ph[0], chosen: ph.some((p) => p.full === data.cover) };
  }).sort((a, b) => b.start.localeCompare(a.start));
  return { items, kinds: data.kinds.filter((k) => items.some((a) => a.kind === k.id)) };
}
const yearCover = (list) => (list.find((a) => a.chosen) || list.find((a) => a.cover) || {}).cover;

function App({ all, kinds }) {
  const kindOf = () => (kinds.some((k) => k.id === location.hash.slice(1)) ? location.hash.slice(1) : "all");
  const [kind, setKind] = useState(kindOf);
  const [view, setView] = useState(() => {
    const v = history.state;                 /* 다른 페이지에 다녀와도 보던 화면으로 */
    return v && v.level && (!v.event || all.some((a) => a.id === v.event)) && (!v.photo || all.some((a) => a.id === v.photo.id && a.ph[v.photo.k])) ? v : HOME;
  });
  const [key, setKey] = useState(null);      /* 화면 사이를 이어 줄 사진 */
  const now = useRef({ view, scroll: {} });
  const app = useRef(), title = useRef();
  const items = kind === "all" ? all : all.filter((a) => a.kind === kind);
  const photoAt = (v) => (v.photo ? all.find((a) => a.id === v.photo.id).ph[v.photo.k].src : null);
  const coverOf = (v) => {
    const c = v.level === "photos" && v.event ? all.find((x) => x.id === v.event).cover
      : v.level === "events" && v.year ? yearCover(items.filter((x) => yearOf(x) === v.year)) : null;
    return c ? c.src : null;
  };

  /* 화면을 바꿉니다. 지원하는 브라우저에서는 고른 사진이 커지며 이어집니다 */
  function show(next, { skip } = {}) {
    const prev = now.current.view;
    const deeper = (next.d || 0) > (prev.d || 0);
    const link = photoAt(deeper ? next : prev) || coverOf(deeper ? next : prev);
    const viewer = !!next.photo || !!prev.photo;
    now.current.scroll[prev.d || 0] = prev.photo ? now.current.scroll[prev.d || 0] : scrollY;
    const apply = () => {
      leaving = -Infinity;
      now.current.view = next;
      flushSync(() => setView(next));
      if (viewer) return;
      title.current.focus({ preventScroll: true });
      const top = app.current.getBoundingClientRect().top + scrollY - 130;   /* 위에 고정된 메뉴만큼 비웁니다 */
      scrollTo({ top: deeper || next.d === prev.d ? Math.min(scrollY, top) : now.current.scroll[next.d || 0] || 0, behavior: "instant" });
    };
    flushSync(() => setKey(link));
    if (skip || calm.matches || !document.startViewTransition) return apply();
    const t = document.startViewTransition(apply);
    [t.ready, t.finished].forEach((p) => p.catch(() => {}));   /* 이어 주는 움직임이 취소돼도 화면은 바뀝니다 */
  }
  const last = useRef(-1000);
  function open(next) {
    /* 두 번 누르기가 다음 화면의 카드까지 누르지 않게 합니다 */
    if (performance.now() - last.current < 400) return;
    last.current = performance.now();
    const v = { ...next, d: (now.current.view.d || 0) + 1, from: now.current.view.level };
    /* 이 화면으로 돌아올 때의 위치는 브라우저 대신 show()가 맞춥니다 */
    history.scrollRestoration = "manual";
    history.pushState(v, "");
    history.scrollRestoration = "auto";
    show(v);
  }
  function tab(level) {
    const v = { level, d: 0 };
    history.replaceState(v, "");
    show(v);
  }
  function pickKind(id) {
    setKind(id);
    history.replaceState(now.current.view, "", id === "all" ? location.pathname + location.search : "#" + id);
  }
  /* 처음 한 번만 적습니다. 분류가 바뀔 때마다 적으면 뒤로 간 자리에 앞 화면이 덮어써집니다 */
  useEffect(() => { history.replaceState(now.current.view, ""); }, []);
  useEffect(() => {
    /* 휴대폰의 뒤로 가기. 아이폰이 이미 화면을 밀어 보여 줬으면 움직임을 겹치지 않습니다 */
    const pop = (e) => { history.scrollRestoration = "auto"; if (!e.state) history.replaceState(HOME, ""); setKind(kindOf()); show(e.state && e.state.level ? e.state : HOME, { skip: e.hasUAVisualTransition }); };
    addEventListener("popstate", pop);
    return () => removeEventListener("popstate", pop);
  }, [kind]);
  useEffect(() => { document.documentElement.classList.toggle("pa-locked", !!view.photo); }, [view]);

  /* 크게 보는 동안에는 같은 사진의 이름표를 뒤쪽 화면에서 뗍니다 */
  const tag = (src) => (!view.photo && src === key ? { viewTransitionName: "ph" } : undefined);
  const event = view.event && all.find((a) => a.id === view.event);
  const heading = event ? event.title : view.year ? `${view.year}년` : { years: "연구실 활동 아카이브", events: "모든 행사", photos: "모든 사진" }[view.level];
  const sub = event ? [`${yearOf(event)}년 ${dates(event)}`, (event.people || []).join(", ")].filter(Boolean).join(" · ")
    : view.year ? `행사 ${items.filter((a) => yearOf(a) === view.year).length}건`
    : view.level === "photos" ? `사진 ${items.reduce((n, a) => n + a.ph.length, 0)}장` : `행사 ${items.length}건`;
  const openPhoto = (a, k) => open({ ...view, photo: { id: a.id, k } });

  const years = [...new Set(items.map(yearOf))];
  const empty = !event && (view.year ? !years.includes(view.year) : view.level === "photos" && !items.some((a) => a.ph.length));

  return <>
    <div className="pa-app" ref={app}>
      <div className="pa-top">
        {view.d > 0 ? <button type="button" className="pa-back" onClick={goBack}><Icon d={LEFT} />{view.from === "years" ? "연도" : view.year ? `${view.year}년` : "행사"}</button>
          : <span className="eyebrow">Activity Log</span>}
        <h2 ref={title} tabIndex={-1}>{heading}</h2><p>{sub}</p>
        {!event && kinds.length > 1 && <div className="pub-tabs" role="group" aria-label="활동 분류">
          {[{ id: "all", name: "전체" }, ...kinds].map((k) => <button type="button" key={k.id} className={`pub-tab${kind === k.id ? " active" : ""}`} aria-pressed={kind === k.id} onClick={() => pickKind(k.id)}>{k.name}</button>)}
        </div>}
      </div>
      <div className="pa-view">
        {empty && <p>{view.level === "photos" ? "이 분류에는 아직 사진이 없습니다." : `${view.year}년에는 이 분류의 행사가 없습니다.`}</p>}
        {view.level === "years" && <Years years={years} items={items} tag={tag} pick={(year) => open({ level: "events", year })} />}
        {view.level === "events" && !empty && <Events items={items} years={view.year ? [view.year] : years} one={!!view.year} tag={tag} pick={(a) => open({ level: "photos", event: a.id, year: view.year })} />}
        {view.level === "photos" && (event ? <Grid a={event} tag={tag} pick={openPhoto} />
          : items.filter((a) => a.ph.length).map((a) => <div className="pa-sec" key={a.id}><h3>{a.title}<small>{yearOf(a)}년 {dates(a)}</small></h3><Grid a={a} tag={tag} pick={openPhoto} /></div>))}
      </div>
      <div className="pa-seg" role="group" aria-label="보기 방식">
        {[["years", "연도"], ["events", "행사"], ["photos", "모든 사진"]].map(([id, name]) =>
          <button type="button" key={id} aria-pressed={view.level === id && (id !== "photos" || !event)} onClick={() => tab(id)}>{name}</button>)}
      </div>
    </div>
    {view.photo && <Viewer a={all.find((x) => x.id === view.photo.id)} start={view.photo.k}
      moved={(k) => { const v = { ...now.current.view, photo: { ...now.current.view.photo, k } }; now.current.view = v;
        /* 닫는 중에 기록을 고치면 뒤로 가기가 취소될 수 있습니다 */
        if (performance.now() - leaving > 1000) history.replaceState(v, ""); }} />}
  </>;
}

function Years({ years, items, tag, pick }) {
  return <div className="pa-cards">{years.map((y) => {
    const list = items.filter((a) => yearOf(a) === y), c = yearCover(list);
    const n = list.reduce((s, x) => s + x.ph.length, 0);
    return c ? <button type="button" key={y} className="pa-card pa-year" onClick={() => pick(y)}>
      <Img p={c} style={tag(c.src)} /><span className="pa-cap"><b>{y}</b><span>행사 {list.length}건, 사진 {n}장</span></span></button>
      : <button type="button" key={y} className="pa-card pa-year pa-bare" onClick={() => pick(y)}><b>{y}</b><span className="pa-names">{list.map((x) => <span key={x.id}>{x.title}</span>)}</span></button>;
  })}</div>;
}

function Events({ items, years, one, tag, pick }) {
  return years.map((y) => {
    const list = items.filter((a) => yearOf(a) === y), some = list.filter((a) => a.ph.length), none = list.filter((a) => !a.ph.length);
    return <div className="pa-sec" key={y}>{!one && <h3>{y}년</h3>}
      {some.length > 0 && <div className="pa-cards">{some.map((a) => <button type="button" key={a.id} className="pa-card" onClick={() => pick(a)}>
        <Img p={a.cover} style={tag(a.cover.src)} /><span className="pa-cap"><b>{a.title}</b><span>{dates(a)}, 사진 {a.ph.length}장</span></span></button>)}</div>}
      {none.length > 0 && <ul className="pa-rest">{none.map((a) => <li key={a.id}><b>{a.title}</b><span>{[dates(a), (a.people || []).join(", "), "사진 없음"].filter(Boolean).join(" · ")}</span></li>)}</ul>}
    </div>;
  });
}

const Grid = ({ a, tag, pick }) => <div className={`pa-grid n${a.ph.length}`}>{a.ph.map((p, k) =>
  <button type="button" key={p.full} data-photo={p.full} aria-label={`${a.title} 사진 ${k + 1} 크게 보기`} onClick={() => pick(a, k)}><Img p={p} style={tag(p.src)} /></button>)}</div>;

function Viewer({ a, start, moved }) {
  const [at, setAt] = useState(start);
  const track = useRef(), root = useRef(), shade = useRef(), strip = useRef(), aim = useRef(start), drag = useRef(null), seen = useRef(new Set());
  const n = a.ph.length;
  /* aim은 보려는 사진, auto는 단추나 방향키로 옮기는 중. 옮기는 동안 지나가는 사진은 세지 않습니다 */
  const auto = useRef(false);
  const see = (k) => { if (k !== aim.current) { aim.current = k; setAt(k); moved(k); } };
  const go = (k, how = "smooth") => {
    see(Math.max(0, Math.min(n - 1, k)));
    auto.current = Math.abs(track.current.scrollLeft - aim.current * track.current.clientWidth) >= 2;
    track.current.scrollTo({ left: aim.current * track.current.clientWidth, behavior: calm.matches ? "instant" : how });
  };
  useLayoutEffect(() => {
    const back = document.activeElement;
    root.current.showModal();
    go(start, "instant");
    const size = () => go(aim.current, "instant");
    const keys = (e) => {
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); go(aim.current + (e.key === "ArrowLeft" ? -1 : 1)); }
    };
    addEventListener("resize", size); addEventListener("keydown", keys);
    return () => { clearTimeout(timer.current); removeEventListener("resize", size); removeEventListener("keydown", keys); 
      /* 닫으면 마지막에 보던 사진 자리로 돌아갑니다 */
      const seenLast = document.querySelector(`[data-photo="${CSS.escape(a.ph[aim.current].full)}"]`) || back;
      if (seenLast) seenLast.scrollIntoView({ block: "nearest", behavior: "instant" });
      setTimeout(() => seenLast && seenLast.focus({ preventScroll: true })); };
  }, []);
  useEffect(() => {
    const el = strip.current, b = el && el.children[at];
    if (b) el.scrollTo({ left: b.offsetLeft - (el.clientWidth - b.offsetWidth) / 2, behavior: calm.matches ? "instant" : "smooth" });
  }, [at]);
  const timer = useRef();
  const scrolled = () => {
    const t = track.current, k = Math.round(t.scrollLeft / t.clientWidth);
    clearTimeout(timer.current);
    if (!auto.current) { if (t.children[k]) see(k); return; }
    if (Math.abs(t.scrollLeft - aim.current * t.clientWidth) < 2) auto.current = false;
    /* 도중에 멈춰 버렸으면 보려던 사진으로 맞춥니다 */
    else timer.current = setTimeout(() => { if (auto.current && track.current) go(aim.current, "instant"); }, 1000);
  };
  const byHand = () => { auto.current = false; clearTimeout(timer.current); };
  /* 사진을 아래로 끌면 닫힙니다 */
  const img = () => track.current.children[at].querySelector("img");
  const down = (e) => { byHand(); if (e.isPrimary && e.pointerType === "touch") drag.current = { x: e.clientX, y: e.clientY, t: e.timeStamp, dy: 0 }; else drag.current = null; };
  const move = (e) => {
    const d = drag.current; if (!d || !e.isPrimary) return;
    const dy = e.clientY - d.y;
    if (!d.on) { if (Math.abs(dy) < 8 || dy < Math.abs(e.clientX - d.x)) return; d.on = true; e.currentTarget.setPointerCapture(e.pointerId); }
    d.dy = Math.max(0, dy);
    const s = img().style; s.transition = "none"; s.transform = `translateY(${d.dy}px) scale(${1 - Math.min(d.dy / 1600, .25)})`;
    shade.current.style.opacity = 1 - Math.min(d.dy / 500, .7);
  };
  const up = (e) => {
    const d = drag.current; drag.current = null; if (!d || !d.on) return;
    if (e.type === "pointerup" && (d.dy > 110 || (d.dy > 24 && d.dy / (e.timeStamp - d.t) > .5))) return goBack();
    const s = img().style; s.transition = "transform .3s var(--out)"; s.transform = ""; shade.current.style.opacity = "";
  };
  return <dialog className="pa-viewer" ref={root} aria-label={`${a.title} 사진`} onCancel={(e) => { e.preventDefault(); goBack(); }}>
    <div className="pa-shade" ref={shade} />
    <div className="pa-vtop"><div><b>{a.title}</b><span aria-live="polite">{yearOf(a)}년 {dates(a)}, {at + 1} / {n}</span></div><button type="button" onClick={goBack}>닫기</button></div>
    <div className="pa-track" ref={track} tabIndex={-1} onScroll={scrolled} onWheel={byHand} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up}>
      {a.ph.map((p, k) => <div className="pa-slide" key={p.full}><div className="pa-fit"><img src={Math.abs(k - at) < 2 || seen.current.has(k) ? (seen.current.add(k), p.full) : undefined} draggable={false} alt={`${a.title} 사진 ${k + 1}`} style={{ "--r": p.r, "--w": `${p.w}px`, backgroundImage: p.sized ? `url("${encodeURI(p.src)}")` : undefined, viewTransitionName: k === at ? "ph" : undefined }} /></div></div>)}
    </div>
    {n > 1 && <><button type="button" className="pa-go l" aria-label="이전 사진" aria-disabled={at === 0} onClick={() => go(aim.current - 1)}><Icon d={LEFT} /></button>
      <button type="button" className="pa-go r" aria-label="다음 사진" aria-disabled={at === n - 1} onClick={() => go(aim.current + 1)}><Icon d={RIGHT} /></button></>}
    <div className="pa-strip" ref={strip}>{n > 1 && a.ph.map((p, k) => <button type="button" key={p.full} aria-current={k === at} aria-label={`${k + 1}번째 사진`} onClick={() => go(k)}><Img p={p} loading="eager" /></button>)}</div>
  </dialog>;
}

const root = document.getElementById("activityApp");
fetch("data/activity.json", { cache: "no-cache" })
  .then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); })
  .then((data) => { const { items, kinds } = load(data); createRoot(root).render(<App all={items} kinds={kinds} />); })
  .catch(() => { root.innerHTML = "<p>활동 기록을 불러오지 못했습니다. 페이지를 새로 고쳐 주세요.</p>"; });
