/* Homepage: skill filter, role links and project cards.
   Projects, skills and roles are defined in data/projects.js.

   Links that open with a filter already on:
     ?role=data-scientist      a preset from ROLES
     ?skills=python,sql        any mix of skills */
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

  // Project pages load this file too, but only need the contact tracking
  document.addEventListener("click", (e) => {
    const link = e.target.closest("a[data-contact]");
    if (link) track("contact_click", { contact_type: link.dataset.contact, page_type: document.body.dataset.pageType || "unknown", role: role || "none" });
  });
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
    if (role) params.set("role", role);
    else if (selected.size) params.set("skills", [...selected].map(slugify).join(","));
    const query = params.size ? "?" + params.toString().replaceAll("%2C", ",") : "";
    try {
      history.replaceState(null, "", location.pathname + query + location.hash);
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

  function card(p) {
    const a = document.createElement("a");
    a.className = "project-card";
    a.href = `projects/${p.slug}.html`;
    a.style.viewTransitionName = "card-" + p.slug;
    a.innerHTML = `
      <canvas class="pc-chart" width="720" height="300" aria-hidden="true"></canvas>
      <span class="pc-body">
        <h3>${p.name}</h3>
        <span class="pc-kind">${p.kind}</span>
        <p>${p.summary}</p>
        <span class="pc-tags">${p.filters
          .map((f) => `<span class="tag${selected.has(f) ? " is-match" : ""}">${f}</span>`).join("")}</span>
      </span>`;
    window.ProjectCharts.draw(a.querySelector("canvas").getContext("2d"), p.id, 60, 36, 600, 228);
    a.addEventListener("click", () =>
      track("project_open", { project_id: p.id, project_name: p.name, slug: p.slug, role: role || "none" }));
    return a;
  }

  function render() {
    const list = visibleProjects();
    grid.replaceChildren(...list.map(card));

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
      track("filter_click", { filter_value: skill, active_skills: [...selected].join(", ") });
    });
    chipRow.appendChild(b);
  });

  resetBtn.addEventListener("click", () => {
    selected.clear();
    role = null;
    update();
    chipRow.querySelector(".chip").focus({ preventScroll: true });
    track("filter_click", { filter_value: "Show all" });
  });

  readAddress();
  writeAddress();
  render();
  // Charts use the site font for their numbers, so redraw once it has loaded
  document.fonts?.load('600 20px "Funnel Sans"').then((f) => { if (f.length) render(); });
  if (role) track("role_link_open", { role });
})();
