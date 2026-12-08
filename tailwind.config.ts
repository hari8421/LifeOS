import type { Config } from "tailwindcss";
import animate from "tailwindcss-animate";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        forest: {
          50: "#f2f7f3",
          100: "#dfeae1",
          200: "#c1d6c6",
          300: "#97bba1",
          400: "#679878",
          500: "#487b5a",
          600: "#356246",
          700: "#2b4f3a",
          800: "#253f30",
          900: "#1f3529",
          950: "#102019",
        },
        cream: {
          50: "#fdfcf8",
          100: "#faf7ef",
          200: "#f4eddd",
          300: "#eadfc5",
          400: "#ddcba6",
          500: "#cbb383",
        },
        clay: {
          50: "#fcf5f1",
          100: "#f8e8df",
          200: "#f0cfc0",
          300: "#e5ac94",
          400: "#d98364",
          500: "#cd6545",
          600: "#bd4f33",
          700: "#9d3e2b",
          800: "#803628",
          900: "#692f24",
        },
        ochre: {
          50: "#fbf8ee",
          100: "#f6efd4",
          200: "#ecdcab",
          300: "#e0c277",
          400: "#d4a54a",
          500: "#c58c32",
          600: "#a96e29",
          700: "#8a5225",
          800: "#724325",
          900: "#613923",
        },
        sky: {
          50: "#f0f7f9",
          100: "#dbecf1",
          200: "#bcdae3",
          300: "#8dbfce",
          400: "#579bb1",
          500: "#3b7f96",
          600: "#34687f",
          700: "#2f5669",
          800: "#2d4858",
          900: "#293e4c",
        },
      },
      fontFamily: {
        sans: ["Manrope", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["Fraunces", "Georgia", "serif"],
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "4xl": "2rem",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(20, 40, 30, 0.04), 0 12px 32px -16px rgba(20, 40, 30, 0.14)",
        lift: "0 2px 4px rgba(20, 40, 30, 0.05), 0 24px 60px -24px rgba(20, 40, 30, 0.24)",
        inset: "inset 0 1px 0 rgba(255,255,255,0.7)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        "soft-pulse": {
          "0%, 100%": { opacity: "1" },
          "50%": { opacity: "0.45" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-6px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-up": "fade-up 0.45s cubic-bezier(0.22, 1, 0.36, 1) both",
        "soft-pulse": "soft-pulse 2.4s ease-in-out infinite",
        float: "float 5s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};

export default config;
