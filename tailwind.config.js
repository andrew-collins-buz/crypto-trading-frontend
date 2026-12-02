/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        hive: {
          bg: "rgb(var(--hive-bg) / <alpha-value>)",
          panel: "rgb(var(--hive-panel) / <alpha-value>)",
          border: "rgb(var(--hive-border) / <alpha-value>)",
          muted: "rgb(var(--hive-muted) / <alpha-value>)",
          ink: "rgb(var(--hive-ink) / <alpha-value>)",
          yellow: "rgb(var(--hive-accent) / <alpha-value>)",
          yellowDim: "rgb(var(--hive-accent-dim) / <alpha-value>)",
          signal: "rgb(var(--hive-signal) / <alpha-value>)",
        },
      },
      fontFamily: {
        display: [
          '"Bricolage Grotesque"',
          '"Sora"',
          "system-ui",
          "sans-serif",
        ],
        body: ['"Sora"', '"Figtree"', "system-ui", "sans-serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "Consolas", "monospace"],
      },
      boxShadow: {
        glass:
          "0 0 0 1px rgba(255,255,255,0.04), 0 16px 40px rgba(8,10,16,0.45)",
      },
      backgroundImage: {
        grid: "linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)",
      },
      backgroundSize: {
        grid: "56px 56px",
      },
    },
  },
  plugins: [],
};
