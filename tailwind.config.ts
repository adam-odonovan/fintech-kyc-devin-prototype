import type { Config } from "tailwindcss";

/** Shared design tokens for internal tools: navy, white, muted gray, restrained teal. */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: {
          50: "#f2f5fa", 100: "#e3e9f3", 200: "#c4d0e3", 300: "#97abcb", 400: "#6280ad",
          500: "#3f5f91", 600: "#2e4a77", 700: "#243b60", 800: "#1a2c4a", 900: "#12203a", 950: "#0b1529",
        },
        teal: {
          50: "#effaf8", 100: "#d5f1ec", 200: "#ade2d9", 300: "#79ccbf", 400: "#45ae9f",
          500: "#2a9284", 600: "#1f766c", 700: "#1d5f58", 800: "#1b4c47", 900: "#1a403c",
        },
      },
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
