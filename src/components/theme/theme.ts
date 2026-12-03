export type Theme = "light" | "dark";

/** Cookie (not localStorage) so the server renders the saved theme without a flash on refresh. */
export const THEME_COOKIE = "ui_theme";
const ONE_YEAR = 60 * 60 * 24 * 365;

export function parseTheme(value: string | undefined | null): Theme {
  return value === "dark" ? "dark" : "light";
}

export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  root.classList.toggle("dark", theme === "dark");
  root.style.colorScheme = theme;
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}
