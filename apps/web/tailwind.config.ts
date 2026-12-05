import type { Config } from "tailwindcss";
const config: Config = {
  content: ["./app/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#182a43",
        muted: "#65758b",
        canvas: "#f4f7fb",
        brand: "#146a63",
        line: "#e2e9f0",
      },
    },
  },
  plugins: [],
};
export default config;
