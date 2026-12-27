/* Dark and light theme. Dark is the default, and a visitor's choice is remembered.
   Loaded in the <head>, so the page never flashes the wrong colors. */
(function () {
  const root = document.documentElement;
  const isLight = () => root.dataset.theme === "light";

  function set(light) {
    if (light) root.dataset.theme = "light";
    else delete root.dataset.theme;
  }
  try { set(localStorage.getItem("theme") === "light"); } catch { /* storage blocked */ }

  document.addEventListener("DOMContentLoaded", () => {
    const button = document.getElementById("themeSwitch");
    const label = () => {
      const text = `Switch to ${isLight() ? "dark" : "light"} theme`;
      button.setAttribute("aria-label", text);
      button.title = text;
    };
    label();
    button.addEventListener("click", () => {
      set(!isLight());
      try { localStorage.setItem("theme", isLight() ? "light" : "dark"); } catch { /* storage blocked */ }
      label();
      window.trackEvent?.("theme_change", { content_id: isLight() ? "light" : "dark" });
      window.dispatchEvent(new Event("themechange"));
    });
  });
})();
