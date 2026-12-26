/* A small slideshow. Stands in for the intro video until it is recorded.
   makeSlides(box, [{ title, text, list, figure }]) returns go(n) to jump to a slide. */
window.makeSlides = function (box, slides) {
  const make = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text) el.textContent = text;
    return el;
  };
  const stage = make("div", "stage"), bar = make("div", "stage-bar"), count = make("span", "stage-count");
  const back = make("button", "", "Back"), next = make("button", "", "Next");
  back.type = next.type = "button";
  stage.tabIndex = 0;
  stage.setAttribute("role", "region");
  stage.setAttribute("aria-label", "Project slideshow");
  slides.forEach((s) => {
    const el = make("div", "s" + (s.figure || s.list ? "" : " s-big"));
    el.append(make("h3", "", s.title));
    if (s.text) el.append(make("p", "", s.text));
    if (s.list) {
      const ol = make("ol");
      s.list.forEach((t) => ol.append(make("li", "", t)));
      el.append(ol);
    }
    if (s.figure) {
      const f = s.figure.cloneNode(true);
      f.querySelectorAll("img").forEach((i) => { i.loading = "eager"; });
      el.append(f);
    }
    stage.append(el);
  });
  let at = 0;
  function go(n) {
    at = (n + slides.length) % slides.length;
    [...stage.children].forEach((el, i) => el.classList.toggle("on", i === at));
    count.textContent = `${at + 1} of ${slides.length}`;
    back.disabled = at === 0;
    next.textContent = at === slides.length - 1 ? "Start again" : "Next";
  }
  back.addEventListener("click", () => go(at - 1));
  next.addEventListener("click", () => go(at + 1));
  stage.addEventListener("click", () => go(at + 1));
  stage.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") go(at + 1);
    if (e.key === "ArrowLeft") go(at - 1);
  });
  bar.append(count, back, next);
  box.classList.add("slides");
  box.replaceChildren(stage, bar);
  go(0);
  return go;
};
