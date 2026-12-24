/* Shared header / footer / nav behavior for all BILAB pages */
(function () {
  const NAV = [
    { href: "members.html", label: "People", key: "members" },
    {
      label: "Research",
      children: [
        { href: "research.html", label: "Research Areas", key: "research" },
        { href: "publications.html", label: "Publications", key: "publications" },
      ],
    },
    {
      label: "Projects",
      children: [
        { href: "lumenizer.html", label: "Lumenizer", key: "lumenizer", cls: "nav-lumen" },
        { href: "kaeda.html", label: "KAEDA", key: "kaeda", cls: "nav-kaeda" },
        { href: "bluespot.html", label: "Blue Spot", key: "bluespot", cls: "nav-blue" },
        { href: "https://mju-bilab.github.io/bi-enterprise-office/", label: "BI Enterprise ↗", key: "aioffice", cls: "nav-blue", external: true },
      ],
    },
    { href: "lectures.html", label: "Lectures", key: "lectures" },
    { href: "activity.html", label: "Our Lab", key: "activity" },
    { href: "contact.html", label: "Contact", key: "contact" },
  ];

  // 404.html is served by GitHub Pages for arbitrary deep paths, where a
  // relative "research.html" resolves against that path instead of the site
  // root. Such pages set data-abs-paths and get "/"-rooted links here.
  const ABS = document.body && document.body.hasAttribute("data-abs-paths");
  const url = (href) => (ABS ? "/" + href : href);

  // The "질문" button opens the chat panel. It stays hidden until
  // js/bilab-chat.js finds it, so a page without the chat has no dead button.
  function headerHTML(activeKey) {
    const linkHTML = (item) => {
      const href = item.external ? item.href : url(item.href);
      const cls = [item.key === activeKey ? "active" : "", item.cls || ""].join(" ").trim();
      const cur = item.key === activeKey ? ' aria-current="page"' : "";
      const ext = item.external ? ' target="_blank" rel="noopener"' : "";
      return `<a href="${href}" class="${cls}"${cur}${ext}>${item.label}</a>`;
    };
    // An item with `children` becomes a dropdown: a button that toggles
    // its .sub list (see initDropdowns), marked active when one of its
    // pages is the current one.
    const links = NAV.map((item) => {
      if (!item.children) return linkHTML(item);
      const active = item.children.some((c) => c.key === activeKey);
      return `<div class="hassub${active ? " active" : ""}">
          <button type="button" class="top" aria-expanded="false">${item.label}<svg class="caret" viewBox="0 0 10 6" aria-hidden="true"><path d="M1 1l4 4 4-4"/></svg></button>
          <div class="sub">${item.children.map(linkHTML).join("")}</div>
        </div>`;
    }).join("");

    return `
    <div class="topbar">
      <div class="wrap">
        <span>Dept. of Industrial &amp; Management Engineering, Myongji University</span>
        <span class="tb-links">
          <a href="https://mju-bilab.github.io/bi-enterprise-office/" target="_blank" rel="noopener">BI Enterprise</a>
          <span class="sep">|</span>
          <a href="https://ideamyongji.github.io" target="_blank" rel="noopener">IDEA 사업단</a>
          <span class="sep">|</span>
          <button type="button" id="themeToggle" class="theme-toggle" aria-label="다크 모드로 전환">Dark</button>
        </span>
      </div>
    </div>
    <header id="siteHeader">
      <nav class="wrap">
        <a href="${url("index.html")}" class="brand">
          <span class="mark">${MARK}</span>
          <span class="bt"><b>BILAB</b><span>Business Intelligence Lab · MJU</span></span>
        </a>
        <div class="menu" id="mainMenu">${links}</div>
        <button type="button" class="ask-btn" data-ask hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg>질문</button>
        <button type="button" class="burger" id="burger" aria-label="메뉴 열기" aria-expanded="false"><span></span><span></span><span></span></button>
      </nav>
    </header>`;
  }

  // BILAB mark ("bi" with the i's dot as a glowing spot). Inline so it takes
  // its colours from CSS: .mark sets currentColor and --spot per context.
  const MARK = `<svg viewBox="-6 -11 132 132" aria-hidden="true"><path fill-rule="evenodd" fill="currentColor" d="M0 12a12 12 0 0 1 12-12H30V30H84V108a12 12 0 0 1-12 12H12a12 12 0 0 1-12-12Z M30 60H56V90H30Z"/><rect x="89" y="30" width="31" height="90" rx="10" fill="currentColor"/><circle class="halo" cx="104.5" cy="11" r="21"/><circle class="spot" cx="104.5" cy="11" r="13"/></svg>`;

  function footerHTML() {
    return `
    <div class="wrap">
      <div class="foot-grid">
        <div class="foot-col">
          <div class="foot-brand"><span class="mark mark-sm">${MARK}</span><b>BILAB</b></div>
          <span>비즈니스 인텔리전스 연구실<br>Business Intelligence Laboratory</span>
          <span>Dept. of Industrial &amp; Management Engineering<br>Myongji University</span>
        </div>
        <div class="foot-col">
          <h2>Explore</h2>
          <a href="${url("research.html")}">Research Areas</a>
          <a href="${url("publications.html")}">Publications</a>
          <a href="${url("lumenizer.html")}" class="nav-lumen">Lumenizer</a>
          <a href="${url("kaeda.html")}" class="nav-kaeda">KAEDA</a>
          <a href="${url("bluespot.html")}" class="nav-blue">Blue Spot</a>
          <a href="https://mju-bilab.github.io/bi-enterprise-office/" target="_blank" rel="noopener" class="nav-blue">BI Enterprise (AI Office) ↗</a>
          <a href="${url("lectures.html")}">Lectures</a>
          <a href="${url("activity.html")}">Our Lab</a>
        </div>
        <div class="foot-col">
          <h2>People</h2>
          <a href="${url("members.html")}#director">Director</a>
          <a href="${url("members.html")}#members">Members</a>
          <a href="${url("members.html")}#alumni">Alumni</a>
          <a href="https://ideamyongji.github.io" target="_blank" rel="noopener">IDEA 사업단 ↗</a>
        </div>
        <div class="foot-col">
          <h2>Contact</h2>
          <a href="mailto:mthan@mju.ac.kr">mthan@mju.ac.kr</a>
          <a href="mailto:mjubilab@gmail.com">mjubilab@gmail.com</a>
          <span>제1공학관 521호 / 541호<br>경기도 용인시 처인구 명지로 116</span>
        </div>
      </div>
      <div class="foot-bottom">
        <span>&copy; <span id="year"></span> Business Intelligence Lab, Myongji University. All rights reserved.</span>
        <span>+82-31-330-6448</span>
      </div>
    </div>`;
  }

  const THEME_KEY = "bilab-theme";
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function initThemeToggle() {
    const btn = document.getElementById("themeToggle");
    if (!btn) return;
    const root = document.documentElement;

    function label() {
      const current = root.getAttribute("data-theme");
      const isDark =
        current === "dark" ||
        (!current && window.matchMedia("(prefers-color-scheme: dark)").matches);
      btn.textContent = isDark ? "Light" : "Dark";
      btn.setAttribute("aria-label", isDark ? "라이트 모드로 전환" : "다크 모드로 전환");
    }
    label();

    btn.addEventListener("click", () => {
      const current = root.getAttribute("data-theme");
      const isDark =
        current === "dark" ||
        (!current && window.matchMedia("(prefers-color-scheme: dark)").matches);
      const next = isDark ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (e) {}
      label();
    });
  }

  // Fade/slide-in each top-level section as it enters the viewport.
  function initScrollReveal() {
    const targets = document.querySelectorAll("main > section, main > .pagehero");
    if (!targets.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) {
      targets.forEach((t) => t.classList.add("reveal-in"));
      return;
    }
    targets.forEach((t) => t.classList.add("reveal"));
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-in");
            io.unobserve(entry.target);
          }
        });
      },
      // threshold 0 (not a percentage) so this fires as soon as any part of
      // a section peeks into view — a percentage threshold like 0.12 can
      // never be satisfied by a section taller than the viewport itself
      // (e.g. Publications' 32-item list on a phone screen), leaving it
      // stuck invisible forever.
      { threshold: 0, rootMargin: "0px 0px -60px 0px" }
    );
    targets.forEach((t) => io.observe(t));
  }

  function createBackToTop() {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "backToTop";
    btn.className = "back-to-top";
    btn.setAttribute("aria-label", "맨 위로 이동");
    btn.textContent = "↑";
    document.body.appendChild(btn);

    btn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
    return btn;
  }

  // Recursively wraps the text inside a node in per-word <span>s (skipping
  // existing tags like <br>/<em> instead of destroying them), tagging each
  // word with a staggered transition-delay via a shared counter.
  function wrapWords(node, counter) {
    if (node.nodeType === Node.TEXT_NODE) {
      const parts = node.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach((part) => {
        if (!part) return;
        if (/^\s+$/.test(part)) {
          frag.appendChild(document.createTextNode(part));
          return;
        }
        const span = document.createElement("span");
        span.className = "rv-word";
        span.textContent = part;
        span.style.transitionDelay = counter.i * 45 + "ms";
        counter.i++;
        frag.appendChild(span);
      });
      node.parentNode.replaceChild(frag, node);
    } else if (node.nodeType === Node.ELEMENT_NODE) {
      Array.from(node.childNodes).forEach((child) => wrapWords(child, counter));
    }
  }

  // Headlines marked .split-reveal fade/blur in word-by-word as they
  // scroll into view, instead of all at once — used sparingly, on a
  // handful of key headlines rather than every heading on the site.
  function initSplitReveal() {
    const els = document.querySelectorAll(".split-reveal");
    if (!els.length) return;
    if (reduceMotion || !("IntersectionObserver" in window)) return;

    els.forEach((el) => {
      const counter = { i: 0 };
      Array.from(el.childNodes).forEach((child) => wrapWords(child, counter));
    });

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("split-in");
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.3, rootMargin: "0px 0px -60px 0px" }
    );
    els.forEach((el) => io.observe(el));
  }

  // A slim desktop-only rail of dots, one per [data-rail-label] element on
  // the page, tracking scroll position and jumping to that section on
  // click. On Publications, a group hidden behind the pub-tab filter is
  // revealed first (by clicking its tab) so the jump always lands somewhere visible.
  function initSectionRail() {
    const targets = Array.from(document.querySelectorAll("[data-rail-label]"));
    if (targets.length < 2) return;

    const nav = document.createElement("nav");
    nav.className = "section-rail";
    nav.setAttribute("aria-label", "섹션 바로가기");

    const links = targets.map((t) => {
      const a = document.createElement("a");
      a.href = "#" + t.id;
      a.setAttribute("aria-label", t.getAttribute("data-rail-label"));
      const label = document.createElement("span");
      label.className = "rail-label";
      label.textContent = t.getAttribute("data-rail-label");
      a.appendChild(label);
      a.addEventListener("click", (e) => {
        e.preventDefault();
        const group = t.closest("[data-pub-group]");
        if (group && getComputedStyle(group).display === "none") {
          const tabBtn = document.querySelector(
            `.pub-tab[data-target="${group.getAttribute("data-pub-group")}"]`
          );
          if (tabBtn) tabBtn.click();
        }
        t.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      });
      nav.appendChild(a);
      return a;
    });

    document.body.appendChild(nav);
    if (!("IntersectionObserver" in window)) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          const idx = targets.indexOf(entry.target);
          if (idx === -1 || !entry.isIntersecting) return;
          links.forEach((l) => l.classList.remove("active"));
          links[idx].classList.add("active");
        });
      },
      { rootMargin: "-40% 0px -50% 0px", threshold: 0 }
    );
    targets.forEach((t) => io.observe(t));
  }

  // Subtle cursor-driven 3D tilt on people/activity cards.
  function initTilt() {
    if (reduceMotion || !window.matchMedia("(hover: hover)").matches) return;
    document.querySelectorAll(".person-card, .gallery-card").forEach((card) => {
      let rafId = 0;
      let lastX = 0;
      let lastY = 0;
      const update = () => {
        rafId = 0;
        const r = card.getBoundingClientRect();
        const px = (lastX - r.left) / r.width - 0.5;
        const py = (lastY - r.top) / r.height - 0.5;
        card.style.transform = `perspective(700px) rotateY(${px * 10}deg) rotateX(${-py * 10}deg) translateY(-2px)`;
      };
      card.addEventListener("mousemove", (e) => {
        lastX = e.clientX;
        lastY = e.clientY;
        if (!rafId) rafId = requestAnimationFrame(update);
      });
      card.addEventListener("mouseleave", () => {
        if (rafId) { cancelAnimationFrame(rafId); rafId = 0; }
        card.style.transform = "";
      });
    });
  }

  // Nav dropdowns open on click/tap and keyboard (CSS adds hover on
  // desktop), and close on an outside click, ESC, or focus leaving them.
  function initDropdowns() {
    const subs = document.querySelectorAll(".menu .hassub");
    if (!subs.length) return;
    const setOpen = (sub, open) => {
      sub.classList.toggle("open", open);
      sub.querySelector(".top").setAttribute("aria-expanded", String(open));
    };
    subs.forEach((sub) => {
      sub.querySelector(".top").addEventListener("click", () => {
        const open = !sub.classList.contains("open");
        subs.forEach((s) => setOpen(s, false));
        setOpen(sub, open);
      });
      sub.addEventListener("focusout", (e) => {
        if (!sub.contains(e.relatedTarget)) setOpen(sub, false);
      });
    });
    document.addEventListener("click", (e) => {
      subs.forEach((s) => {
        if (!s.contains(e.target)) setOpen(s, false);
      });
    });
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      subs.forEach((s) => {
        if (!s.classList.contains("open")) return;
        setOpen(s, false);
        // in the mobile panel ESC closes the whole menu (see mount)
        if (!document.documentElement.classList.contains("nav-open")) s.querySelector(".top").focus();
      });
    });
  }

  function mount() {
    const headerMount = document.getElementById("site-header");
    const footerMount = document.getElementById("site-footer");
    const activeKey = document.body.getAttribute("data-page") || "";

    if (headerMount) headerMount.innerHTML = headerHTML(activeKey);
    if (footerMount) footerMount.innerHTML = footerHTML();

    const yearEl = document.getElementById("year");
    if (yearEl) yearEl.textContent = new Date().getFullYear();

    const header = document.getElementById("siteHeader");
    const backToTopBtn = createBackToTop();
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      // where the button would sit over the text (see .back-to-top in
      // style.css) it only shows while the reader is scrolling up
      if (backToTopBtn && Math.abs(y - lastY) > 5) {
        backToTopBtn.classList.toggle("up", y < lastY);
        lastY = y;
      }
      if (header) header.classList.toggle("scrolled", y > 20);
      if (backToTopBtn) backToTopBtn.classList.toggle("show", y > 700);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const burger = document.getElementById("burger");
    const menu = document.getElementById("mainMenu");
    if (burger && menu) {
      // Below 1024px the menu is a modal panel, so it behaves like one:
      // a click-catching scrim, ESC to dismiss, the page behind it locked
      // against scrolling, and Tab looping inside it rather than wandering
      // into the content the scrim is covering.
      const overlay = document.createElement("div");
      overlay.className = "nav-overlay";
      document.body.appendChild(overlay);

      const desktop = window.matchMedia("(min-width:1025px)");

      function setNav(open, restoreFocus) {
        menu.classList.toggle("open", open);
        overlay.classList.toggle("show", open);
        document.documentElement.classList.toggle("nav-open", open);
        burger.setAttribute("aria-expanded", String(open));
        burger.setAttribute("aria-label", open ? "메뉴 닫기" : "메뉴 열기");
        if (open) {
          if (header) header.classList.add("scrolled");
          const first = menu.querySelector("a");
          if (first) first.focus();
        } else if (restoreFocus) {
          burger.focus();
        }
      }

      burger.addEventListener("click", () =>
        setNav(!menu.classList.contains("open"), true)
      );
      overlay.addEventListener("click", () => setNav(false, true));

      // The chat opens from a document-level listener, so the menu is already
      // closed by the time the panel appears.
      const askBtn = header.querySelector(".ask-btn");
      if (askBtn) {
        askBtn.addEventListener("click", () => {
          if (menu.classList.contains("open")) setNav(false, false);
        });
      }

      document.addEventListener("keydown", (e) => {
        if (!menu.classList.contains("open")) return;
        if (e.key === "Escape") {
          setNav(false, true);
          return;
        }
        if (e.key !== "Tab") return;
        // skip links inside a collapsed dropdown — they can't take focus
        const stops = [burger, ...menu.querySelectorAll("a, button")].filter(
          (el) => el.offsetParent !== null
        );
        const i = stops.indexOf(document.activeElement);
        if (i === -1) return;
        e.preventDefault();
        stops[(i + (e.shiftKey ? -1 : 1) + stops.length) % stops.length].focus();
      });

      // Resizing up to the desktop layout turns the panel back into an
      // inline row — drop the modal state so the scroll lock doesn't stick.
      const onBreakpoint = () => {
        if (desktop.matches && menu.classList.contains("open")) setNav(false, false);
      };
      if (desktop.addEventListener) desktop.addEventListener("change", onBreakpoint);
      else desktop.addListener(onBreakpoint);

      menu.querySelectorAll("a").forEach((a) =>
        a.addEventListener("click", () => setNav(false, false))
      );
    }

    initDropdowns();
    initThemeToggle();
    initScrollReveal();
    initSplitReveal();
    initSectionRail();
    initTilt();
  }

  document.addEventListener("DOMContentLoaded", mount);
})();
