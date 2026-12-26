/* Project pages: puts your recordings in place. Links are in VIDEOS, in data/projects.js. */
(function () {
  const slug = location.pathname.split("/").pop().replace(".html", "");
  const videos = window.VIDEOS?.[slug] || {};
  // Outlines for videos that aren't recorded yet only show on the test site
  const testing = /\/new\//.test(location.pathname) || /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);

  document.querySelectorAll("[data-video]").forEach((box) => {
    const link = videos[box.dataset.video], title = box.dataset.title;
    if (!link) {
      if (!testing) return box.remove();
      const slot = document.createElement("div"), name = document.createElement("b"), hint = document.createElement("span");
      slot.className = "slot";
      name.textContent = `Your video: ${title}`;
      hint.textContent = box.dataset.hint;
      slot.append(name, hint);
      return box.replaceChildren(slot);
    }
    const id = link.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/)([\w-]{11})/)?.[1];
    const el = document.createElement(id ? "iframe" : "video");
    if (id) {
      el.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
      el.allow = "fullscreen; encrypted-media; picture-in-picture";
      el.allowFullscreen = true;
      el.loading = "lazy";
      el.title = title;
    } else {
      el.src = /^https?:/.test(link) ? link : "../" + link;
      el.controls = true;
      el.preload = "metadata";
      el.playsInline = true;
      el.setAttribute("aria-label", title);
      el.addEventListener("play", () => window.trackEvent?.("video_play", { content_id: `${slug}: ${box.dataset.video}` }), { once: true });
    }
    const caption = document.createElement("figcaption");
    caption.textContent = title;
    box.replaceChildren(el, caption);
  });
})();
