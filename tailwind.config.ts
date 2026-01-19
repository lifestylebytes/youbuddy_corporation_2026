import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#0F141A",
        ash: "#59606B",
        bone: "#F6F3EE",
        paper: "#FFFFFF",
        ember: "#E07B5F",
        moss: "#2B746B",
        slate: "#1F2A37"
      },
      boxShadow: {
        card: "0 12px 30px rgba(16, 18, 23, 0.12)"
      },
      borderRadius: {
        xl: "20px"
      }
    }
  },
  plugins: []
};

export default config;
