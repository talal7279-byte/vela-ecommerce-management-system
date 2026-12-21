import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        canvas: "#FAF9F6",
        surface: "#FFFFFF",
        ink: "#111315",
        muted: "#646973",
        line: "#E6E4DF",
        brand: {
          50: "#F0F7F4",
          100: "#D9ECE3",
          200: "#B3D9C7",
          500: "#1F6F50",
          600: "#16593F",
          700: "#114632",
          800: "#0D3526",
          900: "#0A281D",
        },
        amberwarm: {
          50: "#FFFBEB",
          500: "#D97706",
          600: "#B45309",
        },
      },
      fontFamily: {
        sans: [
          "Plus Jakarta Sans",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Monaco",
          "Consolas",
          "monospace",
        ],
      },
      boxShadow: {
        card: "0 1px 2px rgba(17, 19, 21, 0.04), 0 8px 24px -12px rgba(17, 19, 21, 0.08)",
        modal: "0 20px 60px -15px rgba(17, 19, 21, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
