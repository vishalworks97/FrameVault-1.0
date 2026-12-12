/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        noir: {
          950: "#08090C",
          900: "#0E1015",
          850: "#14171F",
          800: "#1B1F2A",
          700: "#272C3A",
        },
        gold: {
          300: "#F6DB8E",
          400: "#EBC364",
          500: "#D9A83E",
          600: "#B88622",
        },
        crimson: {
          500: "#C83E4D",
          600: "#A42B39",
        },
      },
      fontFamily: {
        display: ['"Playfair Display"', "Georgia", "serif"],
        sans: ['"Plus Jakarta Sans"', "Inter", "system-ui", "sans-serif"],
      },
      boxShadow: {
        cinema: "0 24px 64px -12px rgba(0, 0, 0, 0.85)",
        goldGlow: "0 0 28px rgba(235, 195, 100, 0.22)",
      },
    },
  },
  plugins: [],
};
