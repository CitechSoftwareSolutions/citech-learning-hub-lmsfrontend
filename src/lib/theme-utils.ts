export type ThemeMode = "light" | "dark" | "system";
export type AccentColor = "blue" | "teal" | "sapphire" | "violet" | "amber" | "black";

export const DEFAULT_THEME_MODE: ThemeMode = "light";
export const DEFAULT_ACCENT_COLOR: AccentColor = "blue";

/**
 * Apply dark/light class and color-scheme to document.documentElement
 */
export function applyDomTheme(theme: ThemeMode) {
  if (typeof window === "undefined") return;
  const root = document.documentElement;
  const isDark =
    theme === "dark" ||
    (theme === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);

  if (isDark) {
    root.classList.add("dark");
    root.classList.remove("light");
    root.style.colorScheme = "dark";
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
    root.style.colorScheme = "light";
  }
}

/**
 * Apply data-accent attribute to document.documentElement
 */
export function applyDomAccent(accent: string) {
  if (typeof window === "undefined") return;
  document.documentElement.setAttribute("data-accent", accent || DEFAULT_ACCENT_COLOR);
}

// =============================================================
// ADMIN THEME & ACCENT MANAGEMENT (ISOLATED)
// =============================================================

/**
 * Get stored Admin theme (default 'light')
 */
export function getStoredAdminTheme(): ThemeMode {
  if (typeof window === "undefined") return DEFAULT_THEME_MODE;
  return (localStorage.getItem("citech_admin_theme_mode") as ThemeMode) || DEFAULT_THEME_MODE;
}

/**
 * Get stored Admin accent color (default 'blue' green)
 */
export function getStoredAdminAccent(): AccentColor {
  if (typeof window === "undefined") return DEFAULT_ACCENT_COLOR;
  return (localStorage.getItem("citech_admin_accent_color") as AccentColor) || DEFAULT_ACCENT_COLOR;
}

/**
 * Apply Admin theme mode
 */
export function applyAdminTheme(theme: ThemeMode = DEFAULT_THEME_MODE) {
  if (typeof window === "undefined") return;
  try {
    const current = localStorage.getItem("citech_admin_theme_mode");
    if (current !== theme) {
      localStorage.setItem("citech_admin_theme_mode", theme);
      window.dispatchEvent(new Event("citech_admin_theme_updated"));
    }
  } catch (e) {}
  applyDomTheme(theme);
}

/**
 * Apply Admin accent color
 */
export function applyAdminAccent(accent: string = DEFAULT_ACCENT_COLOR) {
  if (typeof window === "undefined") return;
  try {
    const current = localStorage.getItem("citech_admin_accent_color");
    if (current !== accent) {
      localStorage.setItem("citech_admin_accent_color", accent);
      window.dispatchEvent(new Event("citech_admin_accent_updated"));
    }
  } catch (e) {}
  applyDomAccent(accent);
}

// =============================================================
// STUDENT THEME & ACCENT MANAGEMENT (ISOLATED)
// =============================================================

/**
 * Get stored Student theme (default 'light')
 */
export function getStoredStudentTheme(): ThemeMode {
  if (typeof window === "undefined") return DEFAULT_THEME_MODE;
  return (localStorage.getItem("citech_student_theme_mode") as ThemeMode) || DEFAULT_THEME_MODE;
}

/**
 * Get stored Student accent color (default 'blue' green)
 */
export function getStoredStudentAccent(): AccentColor {
  if (typeof window === "undefined") return DEFAULT_ACCENT_COLOR;
  return (localStorage.getItem("citech_student_accent_color") as AccentColor) || DEFAULT_ACCENT_COLOR;
}

/**
 * Apply Student theme mode
 */
export function applyStudentTheme(theme: ThemeMode = DEFAULT_THEME_MODE) {
  if (typeof window === "undefined") return;
  try {
    const current = localStorage.getItem("citech_student_theme_mode");
    if (current !== theme) {
      localStorage.setItem("citech_student_theme_mode", theme);
      window.dispatchEvent(new Event("citech_student_theme_updated"));
    }
  } catch (e) {}
  applyDomTheme(theme);
}

/**
 * Apply Student accent color
 */
export function applyStudentAccent(accent: string = DEFAULT_ACCENT_COLOR) {
  if (typeof window === "undefined") return;
  try {
    const current = localStorage.getItem("citech_student_accent_color");
    if (current !== accent) {
      localStorage.setItem("citech_student_accent_color", accent);
      window.dispatchEvent(new Event("citech_student_accent_updated"));
    }
  } catch (e) {}
  applyDomAccent(accent);
}
