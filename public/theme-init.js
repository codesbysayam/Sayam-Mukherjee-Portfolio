(function () {
  try {
    var isMobile = window.matchMedia("(pointer: coarse)").matches;
    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var mode = reducedMotion || isMobile ? "reduced" : "full";
    document.documentElement.dataset.performance = mode;

    var rememberedPref = null;
    try {
      rememberedPref = localStorage.getItem("sayam_remember_theme");
    } catch (e) {}

    var savedTheme = null;
    if (rememberedPref !== "false") {
      try {
        savedTheme = localStorage.getItem("sayam_theme") || localStorage.getItem("theme");
      } catch (e) {}
    }
    if (!savedTheme) {
      try {
        savedTheme = sessionStorage.getItem("sayam_theme_session");
      } catch (e) {}
    }

    var systemPrefersLight =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-color-scheme: light)").matches;

    var initialTheme =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : systemPrefersLight
          ? "light"
          : "dark";

    if (initialTheme === "light") {
      document.documentElement.classList.add("light");
      document.documentElement.classList.remove("dark");
      document.documentElement.setAttribute("data-theme", "light");
      document.documentElement.style.colorScheme = "light";
    } else {
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-theme", "dark");
      document.documentElement.style.colorScheme = "dark";
    }

    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute("content", initialTheme === "light" ? "#F2F1E8" : "#1D201A");
    }
  } catch (e) {}
})();
