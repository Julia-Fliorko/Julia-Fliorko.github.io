/* Homepage: skill filter, role links and project cards.
   Projects, skills and roles are defined in data/projects.js.

   Links that open with a filter already on:
     ?role=data-scientist      a preset from ROLES
     ?skills=python,sql        any mix of skills
     &view=gallery             opens the gallery instead of the cards
     &for=company              names who you sent it to, for the statistics */
(function () {
  const { PROJECTS, SKILLS, ROLES } = window;
  const grid = document.getElementById("projectGrid");
  const chipRow = document.getElementById("skillFilters");
  const statusEl = document.getElementById("filterStatus");
  const resetBtn = document.getElementById("filterReset");

  const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const track = (name, params) => window.trackEvent?.(name, params);

  const selected = new Set();
  let role = null;
  let view = "cards";

  // Project pages load this file too, but have no project list
  if (!grid) return;

  /* ---------- Reading and writing the address ---------- */
  function readAddress() {
    let query = location.search;
    // Coming back from a project page: keep the filter the visitor had
    const back = document.referrer.startsWith(location.origin) && document.referrer.includes("/projects/");
    try {
      if (!query && back) query = sessionStorage.getItem("filter") || "";
    } catch { /* storage blocked */ }

    const params = new URLSearchParams(query);
    if (params.get("view") === "gallery") view = "gallery";
    const wanted = slugify(params.get("role") || "");
    if (Object.hasOwn(ROLES, wanted)) {
      role = wanted;
      ROLES[role].filters.forEach((s) => selected.add(s));
      return;
    }
    const skills = (params.get("skills") || "").split(",").map(slugify);
    SKILLS.filter((s) => skills.includes(slugify(s))).forEach((s) => selected.add(s));
  }

  function writeAddress() {
    const params = new URLSearchParams(location.search);
    params.delete("role");
    params.delete("skills");
    params.delete("view");
    if (view === "gallery") params.set("view", view);
    if (role) params.set("role", role);
    else if (selected.size) params.set("skills", [...selected].map(slugify).join(","));
    const query = params.size ? "?" + params.toString().replaceAll("%2C", ",") : "";
    try {
      // Called on the prototype so Analytics doesn't count each filter change as a page view
      History.prototype.replaceState.call(history, null, "", location.pathname + query + location.hash);
      sessionStorage.setItem("filter", query);
    } catch { /* opened as a local file */ }
  }

  /* ---------- Drawing ---------- */
  function visibleProjects() {
    const list = PROJECTS.filter((p) => !selected.size || p.filters.some((f) => selected.has(f)));
    if (!role) return list;
    const rank = (p) => { const i = ROLES[role].order.indexOf(p.id); return i < 0 ? 99 : i; };
    return list.sort((a, b) => rank(a) - rank(b));
  }

  const tags = (p) => `<span class="pc-tags">${p.filters
    .map((f) => `<span class="tag${selected.has(f) ? " is-match" : ""}">${f}</span>`).join("")}</span>`;
  const poster = (p, lazy) => `<img src="assets/images/posters/${p.slug}.webp" width="1200" height="1600"
    alt="${p.poster}"${lazy ? ' loading="lazy"' : ""} />`;
  const opened = (p) => () =>
    track("project_open", { content_id: p.slug, content_type: view });

  function card(p) {
    const a = document.createElement("a");
    a.className = "project-card";
    a.href = `projects/${p.slug}.html`;
    a.style.viewTransitionName = "card-" + p.slug;
    a.innerHTML = `<span class="frame">${poster(p, true)}</span>
      <h3>${p.name}</h3><span class="pc-kind">${p.kind}</span>${tags(p)}`;
    a.addEventListener("click", opened(p));
    return a;
  }

  function slide(p) {
    const el = document.createElement("article");
    el.className = "slide";
    el.dataset.slug = p.slug;
    el.innerHTML = `<span class="frame">${poster(p, true)}</span>
      <div>
        <h3>${p.name}</h3><span class="pc-kind">${p.kind}</span>
        <dl>
          <div><dt>Question</dt><dd>${p.question}</dd></div>
          <div><dt>What I did</dt><dd>${p.did}</dd></div>
          <div><dt>What I found</dt><dd>${p.found}</dd></div>
        </dl>
        ${tags(p)}
        <a class="btn btn-primary" href="projects/${p.slug}.html">Open the project</a>
      </div>`;
    el.querySelector("a").addEventListener("click", opened(p));
    return el;
  }

  /* ---------- Gallery ---------- */
  const gallery = document.getElementById("gallery");
  const strip = document.getElementById("galleryTrack");
  const prev = document.getElementById("galleryPrev");
  const next = document.getElementById("galleryNext");
  const count = document.getElementById("galleryCount");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const seen = new Set();
  let at = 0;

  function showing() {
    const slides = [...strip.children];
    if (gallery.hidden || !slides.length) return;
    const atEnd = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    const left = (s) => Math.abs(s.offsetLeft - slides[0].offsetLeft - strip.scrollLeft);
    at = atEnd && strip.scrollLeft > 4 ? slides.length - 1 : slides.reduce((best, s, i) => (left(s) < left(slides[best]) ? i : best), 0);
    prev.disabled = at === 0;
    next.disabled = at === slides.length - 1;
    const label = `${at + 1} of ${slides.length}`;
    if (count.textContent !== label) count.textContent = label;
    const slug = slides[at].dataset.slug;
    if (!seen.has(slug)) { seen.add(slug); track("poster_view", { content_id: slug }); }
  }
  function go(step) {
    const target = strip.children[at + step];
    if (!target) return;
    strip.scrollTo({ left: target.offsetLeft - strip.children[0].offsetLeft, behavior: calm.matches ? "auto" : "smooth" });
  }
  let wait;
  strip.addEventListener("scroll", () => { clearTimeout(wait); wait = setTimeout(showing, 90); }, { passive: true });
  prev.addEventListener("click", () => go(-1));
  next.addEventListener("click", () => go(1));
  strip.addEventListener("keydown", (e) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (step) { e.preventDefault(); go(step); }
  });

  /* ---------- Poster tilt ---------- */
  document.getElementById("portfolio").addEventListener("pointermove", (e) => {
    const el = e.pointerType !== "touch" && !calm.matches && e.target.closest(".project-card, .slide .frame");
    if (!el) return;
    const foil = el.matches(".frame") ? el : el.querySelector(".frame");
    const b = foil.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - b.left) / b.width)), y = Math.min(1, Math.max(0, (e.clientY - b.top) / b.height));
    foil.style.setProperty("--mx", x * 100 + "%");
    foil.style.setProperty("--my", y * 100 + "%");
    foil.style.setProperty("--ry", (x - 0.5) * 14 + "deg");
    foil.style.setProperty("--rx", (0.5 - y) * 10 + "deg");
    el.addEventListener("pointerleave", () => { foil.style.setProperty("--rx", "0deg"); foil.style.setProperty("--ry", "0deg"); }, { once: true });
  });

  function render() {
    const list = visibleProjects();
    const wide = view === "gallery";
    grid.hidden = wide;
    gallery.hidden = !wide;
    grid.replaceChildren(...(wide ? [] : list.map(card)));
    strip.replaceChildren(...(wide ? list.map(slide) : []));
    if (wide) { strip.scrollLeft = 0; showing(); }
    document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));

    chipRow.querySelectorAll(".chip").forEach((b) => {
      const on = selected.has(b.dataset.skill);
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-pressed", String(on));
    });

    const filtered = selected.size > 0;
    resetBtn.hidden = !filtered;
    statusEl.textContent = !filtered
      ? `All ${PROJECTS.length} projects`
      : `${list.length} of ${PROJECTS.length} projects` + (role ? `, picked for a ${ROLES[role].label} role` : "");

    // The hero dims charts of projects that are filtered out
    window.visibleProjects = filtered ? list.map((p) => p.id) : null;
    window.dispatchEvent(new CustomEvent("projects:filtered", { detail: { ids: window.visibleProjects } }));
  }

  function update() {
    writeAddress();
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (document.startViewTransition && !still) document.startViewTransition(render);
    else render();
  }

  /* ---------- Events ---------- */
  SKILLS.forEach((skill) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "chip";
    b.dataset.skill = skill;
    b.textContent = skill;
    b.addEventListener("click", () => {
      if (!selected.delete(skill)) selected.add(skill);
      role = null; // the visitor is choosing for themselves now
      update();
      track("filter_click", { content_id: skill, active_skills: [...selected].join(", ") });
    });
    chipRow.appendChild(b);
  });

  resetBtn.addEventListener("click", () => {
    selected.clear();
    role = null;
    update();
    chipRow.querySelector(".chip").focus({ preventScroll: true });
    track("filter_click", { content_id: "Show all" });
  });

  document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
    if (view === b.dataset.view) return;
    view = b.dataset.view;
    update();
    track("view_change", { content_id: view });
  }));

  readAddress();
  writeAddress();
  render();
  if (role) track("role_link_open", { content_id: role });
})();
