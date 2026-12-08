"use strict";

const THEME_STORAGE_KEY = "swasthya-dashboard-theme";

function readThemePreference() {
  try {
    return localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  } catch (error) {
    console.warn("Unable to read theme preference.", error);
    return "light";
  }
}

function applyTheme(theme) {
  const isDark = theme === "dark";
  document.documentElement.dataset.theme = isDark ? "dark" : "light";

  const toggle = document.getElementById("themeToggle");
  if (toggle) {
    toggle.textContent = isDark
      ? "Switch to light mode"
      : "Switch to dark mode";
    toggle.setAttribute("aria-pressed", String(isDark));
  }
}

applyTheme(readThemePreference());

document.addEventListener("DOMContentLoaded", () => {
  const toggle = document.getElementById("themeToggle");
  if (!toggle) {
    return;
  }

  toggle.addEventListener("click", () => {
    const theme =
      document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch (error) {
      console.warn("Unable to save theme preference.", error);
      alert("Theme changed, but your preference could not be saved.");
    }
  });
});

window.addEventListener("storage", (event) => {
  if (event.key === THEME_STORAGE_KEY) {
    applyTheme(event.newValue === "dark" ? "dark" : "light");
  }
});
