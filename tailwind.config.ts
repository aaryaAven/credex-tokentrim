import type { Config } from "tailwindcss";

// Tell Tailwind which files contain class names it should generate CSS for.
const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {},
  },
  plugins: [],
};

export default config;
