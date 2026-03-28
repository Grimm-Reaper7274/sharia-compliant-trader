import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        app: {
          bg: "rgb(var(--color-bg) / <alpha-value>)",
          panel: "rgb(var(--color-panel) / <alpha-value>)",
          panelAlt: "rgb(var(--color-panel-alt) / <alpha-value>)",
          soft: "rgb(var(--color-soft) / <alpha-value>)",
          line: "rgb(var(--color-line) / <alpha-value>)",
          text: "rgb(var(--color-text) / <alpha-value>)",
          muted: "rgb(var(--color-muted) / <alpha-value>)",
          brand: "rgb(var(--color-brand) / <alpha-value>)",
          brandAlt: "rgb(var(--color-brand-alt) / <alpha-value>)",
          gold: "rgb(var(--color-gold) / <alpha-value>)",
          success: "rgb(var(--color-success) / <alpha-value>)",
          warning: "rgb(var(--color-warning) / <alpha-value>)",
          danger: "rgb(var(--color-danger) / <alpha-value>)",
          info: "rgb(var(--color-info) / <alpha-value>)"
        }
      },
      fontFamily: {
        body: ["Aptos", "Segoe UI", "Trebuchet MS", "sans-serif"],
        display: ["Bahnschrift", "Aptos", "Segoe UI", "sans-serif"]
      },
      boxShadow: {
        panel: "0 26px 80px rgba(5, 10, 22, 0.35)",
        glow: "0 0 0 1px rgba(74, 222, 128, 0.18), 0 24px 60px rgba(7, 70, 76, 0.28)"
      },
      backgroundImage: {
        "hero-mesh":
          "radial-gradient(circle at top left, rgba(20, 184, 166, 0.24), transparent 36%), radial-gradient(circle at top right, rgba(59, 130, 246, 0.18), transparent 30%), radial-gradient(circle at bottom, rgba(234, 179, 8, 0.12), transparent 34%)"
      }
    }
  },
  plugins: []
};

export default config;
