/* Project pages: puts your recordings in place. Links are in VIDEOS, in data/projects.js. */
(function () {
  const slug = location.pathname.split("/").pop().replace(".html", "");
  const videos = window.VIDEOS?.[slug] || {};
  const text = (el) => el?.textContent.trim();

  // Until the intro video exists, a slideshow made from the page itself takes its place
  function outline() {
    const project = window.PROJECTS?.find((p) => p.slug === slug);
    return [
      { title: project?.question || text(document.querySelector("h1")) },
      { title: "The data", text: text(document.querySelector("#data .key")) },
      ...[...document.querySelectorAll(".finding")].map((f) => ({ title: text(f.querySelector("h3")), figure: f.querySelector("figure") })),
      { title: "How I did it", list: [...document.querySelectorAll(".steps b")].map(text) },
      { title: "The answer", text: text(document.querySelector(".answer")) },
    ];
  }

  document.querySelectorAll("[data-video]").forEach((box) => {
    const link = videos[box.dataset.video], title = box.dataset.title;
    if (!link) {
      if (box.dataset.video === "intro") window.makeSlides(box, outline());
      else box.remove();
      return;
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

  // The stars are heavy, so they load only when the bottom of the page is near
  const call = document.getElementById("call");
  if (call) new IntersectionObserver((entries, watcher) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    watcher.disconnect();
    const script = document.createElement("script");
    script.src = "../assets/js/call-stars.js";
    document.body.append(script);
  }, { rootMargin: "1200px" }).observe(call);
})();
