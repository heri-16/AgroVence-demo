export const COLOR_THEMES = [
  { id: "verde", label: "Verde", swatch: "#1f7a3d" },
  { id: "pizarra", label: "Pizarra", swatch: "#27272a" },
  { id: "arena", label: "Arena", swatch: "#b45309" },
  { id: "oceano", label: "Océano", swatch: "#0369a1" },
] as const;

export type ColorThemeId = (typeof COLOR_THEMES)[number]["id"];

export const COLOR_THEME_DEFAULT: ColorThemeId = "verde";
export const COLOR_THEME_STORAGE_KEY = "agrovence-color-theme";

/** Script inyectado antes de hidratar para aplicar el tema de color guardado sin parpadeo visual. */
export const COLOR_THEME_INIT_SCRIPT = `
try {
  var t = localStorage.getItem("${COLOR_THEME_STORAGE_KEY}");
  if (t && t !== "${COLOR_THEME_DEFAULT}") document.documentElement.setAttribute("data-color-theme", t);
} catch (e) {}
`;
