import type { Config } from "tailwindcss";
export default {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: { extend: {
    colors: { ink: "#0d0d0d", cream: "#f4f1ec", accent: { DEFAULT: "var(--accent)", ink: "var(--accent-ink)", deep: "var(--accent-deep)" }, danger: "#b3260a" },
    fontFamily: { display: ["var(--font-display)", "Impact", "sans-serif"], body: ["var(--font-body)", "system-ui", "sans-serif"] },
    transitionTimingFunction: { soft: "cubic-bezier(.16,1,.3,1)" },
    maxWidth: { page: "1500px" },
  } },
} satisfies Config;
