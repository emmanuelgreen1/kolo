/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: "#0a0a1a",
          800: "#12122a",
          700: "#1a1a3a",
          600: "#22224a",
        },
        purple: {
          DEFAULT: "#7c3aed",
          light: "#9d68f0",
          dark: "#5b21b6",
        },
        gold: {
          DEFAULT: "#f59e0b",
          light: "#fbbf24",
          dark: "#d97706",
        },
      },
    },
  },
  plugins: [],
};
