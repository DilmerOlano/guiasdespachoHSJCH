/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#f4f8fb",
          100: "#dfeaf4",
          500: "#2f6b9a",
          700: "#184a73",
          900: "#0d2438"
        }
      },
      boxShadow: {
        panel: "0 18px 60px rgba(13, 36, 56, 0.12)"
      }
    }
  },
  plugins: []
};
