export type ThemeId = "obsidian" | "parchment" | "moss" | "dusk";

export interface ThemeOption {
  id: ThemeId;
  label: string;
  swatchBg: string;
  swatchSurface: string;
  swatchAccent: string;
}

export const THEME_OPTIONS: ThemeOption[] = [
  {
    id: "obsidian",
    label: "Obsidian",
    swatchBg: "#0B0F1A",
    swatchSurface: "#171D30",
    swatchAccent: "#D99B3A",
  },
  {
    id: "parchment",
    label: "Parchment",
    swatchBg: "#F5F1E8",
    swatchSurface: "#FFFFFF",
    swatchAccent: "#B4690E",
  },
  {
    id: "moss",
    label: "Forest",
    swatchBg: "#0B1512",
    swatchSurface: "#13231F",
    swatchAccent: "#34B885",
  },
  {
    id: "dusk",
    label: "Dusk",
    swatchBg: "#131024",
    swatchSurface: "#1E1938",
    swatchAccent: "#C89B54",
  },
];

const THEME_STORAGE_KEY = "socratic_rpg_theme_v1";

export function loadSavedTheme(): ThemeId {
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY);
    if (raw === "obsidian" || raw === "parchment" || raw === "moss" || raw === "dusk") {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return "obsidian";
}

export function applyTheme(theme: ThemeId): void {
  document.documentElement.setAttribute("data-theme", theme);
  document.documentElement.classList.toggle("dark", theme !== "parchment");
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage errors
  }
}
