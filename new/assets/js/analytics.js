/* Visitor statistics, sent to Google Analytics (GA4).
   The full list of events and how to read them is in README.md. */
(function () {
  // Which role link, and which company it was sent to, for the whole visit
  const context = {};
  try {
    const params = new URLSearchParams(location.search);
    for (const key of ["role", "for"]) {
      const value = params.get(key) || sessionStorage.getItem("visit-" + key);
      if (!value) continue;
      sessionStorage.setItem("visit-" + key, value);
      context[key === "for" ? "sent_to" : "link_role"] = value.slice(0, 80);
    }
  } catch { /* storage blocked */ }

  window.trackEvent = function (name, params = {}) {
    if (typeof window.gtag !== "function") return;
    window.gtag("event", name, { ...context, ...params });
  };

  const page = location.pathname.split("/").pop().replace(".html", "") || "index";

  /* ---------- Time: only counts while the tab is in front ---------- */
  const spent = {}; // section id -> milliseconds on screen
  const showing = new Set();
  let active = 0, last = performance.now();

  function tick() {
    const now = performance.now(), ms = now - last;
    last = now;
    if (document.hidden) return;
    active += ms;
    showing.forEach((id) => { spent[id] = (spent[id] || 0) + ms; });
  }

  const watcher = new IntersectionObserver((entries) => {
    tick();
    entries.forEach((e) => (e.isIntersecting ? showing.add(e.target.id) : showing.delete(e.target.id)));
  }, { rootMargin: "-45% 0px -45% 0px" }); // the section crossing the middle of the screen
  document.querySelectorAll("section[id]").forEach((s) => watcher.observe(s));

  function send() {
    const seconds = Math.round(active / 1000);
    if (seconds >= 2) window.trackEvent("page_time", { content_id: page, seconds, transport_type: "beacon" });
    for (const id of Object.keys(spent)) {
      const s = Math.round(spent[id] / 1000);
      if (s >= 2) window.trackEvent("section_time", { content_id: `${page}: ${id}`, seconds: s, transport_type: "beacon" });
      delete spent[id];
    }
    active = 0;
  }
  // Leaving, closing or switching tab all pass through here
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      const now = performance.now(), ms = now - last;
      last = now;
      active += ms;
      showing.forEach((id) => { spent[id] = (spent[id] || 0) + ms; });
      send();
    } else last = performance.now();
  });

  /* ---------- Scroll depth (Analytics records 90% by itself) ---------- */
  const marks = [25, 50, 75];
  addEventListener("scroll", () => {
    const room = document.documentElement.scrollHeight - innerHeight;
    while (marks.length && room > 0 && (scrollY / room) * 100 >= marks[0]) {
      window.trackEvent("scroll_depth", { content_id: page, percent: marks.shift() });
    }
  }, { passive: true });

  /* ---------- Clicks ---------- */
  document.addEventListener("click", (e) => {
    const el = e.target.closest("a, button");
    // Filters, posters and the gallery send their own, more specific events
    if (!el || el.closest(".filters, .project-card, .slide, .gallery-nav")) return;
    if (el.dataset.contact) window.trackEvent("contact_click", { content_id: el.dataset.contact, page });
    else window.trackEvent("site_click", { content_id: (el.textContent || el.getAttribute("aria-label") || "").trim().replace(/\s+/g, " ").slice(0, 80), page });
  });
})();
