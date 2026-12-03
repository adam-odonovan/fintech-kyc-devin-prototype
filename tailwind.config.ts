import type { Config } from "tailwindcss";
import { brandPalette } from "./src/brand/palette";

/** Shared design tokens for internal tools: navy, white, muted gray, restrained teal (see src/brand). */
const config: Config = {
  darkMode: "class",
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: brandPalette,
      fontFamily: {
        sans: ["Inter", "ui-sans-serif", "system-ui", "-apple-system", "Segoe UI", "Roboto", "Helvetica Neue", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 1px 2px rgba(18, 32, 58, 0.06), 0 1px 3px rgba(18, 32, 58, 0.08)",
      },
    },
  },
  plugins: [],
};

export default config;
