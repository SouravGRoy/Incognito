/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./App.{js,jsx,ts,tsx}",
    "./app/**/*.{js,jsx,ts,tsx}",
    "./src/**/*.{js,jsx,ts,tsx}",
  ],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        pastel: {
          pink: "#FFB3D9",
          lavender: "#C3B1E1",
          blue: "#A8D8EA",
          peach: "#FFDAC1",
          mint: "#B2F7EF",
        },
      },
    },
  },
  plugins: [],
};
