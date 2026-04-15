import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        navy: "#1A1A40",
        sage: "#76A06F",
        gold: "#F7C948",
        ink: "#12162A",
        mist: "#EEF2F1",
      },
      fontFamily: {
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
      },
      boxShadow: {
        panel: "0 24px 60px rgba(20, 26, 58, 0.12)",
      },
      backgroundImage: {
        "fin-radial":
          "radial-gradient(circle at top left, rgba(247, 201, 72, 0.2), transparent 30%), radial-gradient(circle at bottom right, rgba(118, 160, 111, 0.16), transparent 28%)",
      },
    },
  },
  plugins: [],
} satisfies Config;
