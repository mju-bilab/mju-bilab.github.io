/* Single source of truth for publication counts. publications.html's
   markup (.pub-item under each [data-pub-group]) IS the data — instead
   of keeping separate hardcoded numbers in sync across index.html,
   research.html and publications.html itself, every page asks this
   function, which counts the live DOM when already on publications.html
   and otherwise fetches+parses that page once. */
(function () {
  let cached = null;
  const pages = {};

  // One of the site's own pages, fetched and parsed once per visit. Resolves to
  // null when it can't be read, so callers keep their fallback instead of a 0.
  window.getSitePage = function (href) {
    if (!pages[href]) {
      pages[href] = fetch(href)
        .then((res) => (res.ok ? res.text() : null))
        .then((html) => (html ? new DOMParser().parseFromString(html, "text/html") : null))
        .catch(() => null);
    }
    return pages[href];
  };

  function countFrom(doc) {
    return {
      refereed: doc.querySelectorAll('[data-pub-group="refereed"] .pub-item').length,
      wip: doc.querySelectorAll('[data-pub-group="wip"] .pub-item').length,
      conf: doc.querySelectorAll('[data-pub-group="conf"] .pub-item').length,
    };
  }

  window.getPubCounts = async function () {
    if (cached) return cached;
    if (document.querySelector("[data-pub-group]")) {
      cached = countFrom(document);
      return cached;
    }
    const doc = await window.getSitePage("publications.html");
    cached = doc && doc.querySelector(".pub-item") ? countFrom(doc) : null;
    return cached;
  };
})();
