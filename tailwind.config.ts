import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        ink: "#101217",
        ash: "#5A606B",
        bone: "#F7F5F2",
        paper: "#FFFFFF",
        ember: "#E06B3E",
        moss: "#2F7B61",
        slate: "#1D2733"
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
