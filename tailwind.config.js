/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class"],
    content: [
    "./index.html",
    "./src/**/*.{js,jsx,ts,tsx}",
    "./renderer/**/*.{js,jsx,ts,tsx}",  // ✅ Add this
  ],
  theme: {
  	extend: {
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
      spacing: {
        'none': '0', // 0px
        'xxs': '0.125rem', // 2px
        'xs': '0.25rem',  // 4px
        's': '0.375rem',  // 6px
        'm': '0.5rem',    // 8px
        'l': '0.75rem',   // 12px
        'xl': '1rem',     // 16px
        '2xl': '1.25rem', // 20px
        '3xl': '1.5rem',  // 24px
        '4xl': '2rem',    // 32px
        '5xl': '2.5rem',  // 40px
        '6xl': '3rem',    // 48px
        '7xl': '4rem',    // 64px
        '8xl': '5rem',    // 80px
      },
  		colors: { 
        "basic-white": "#ffffff",
        "primary-50": "#f8f9ff",
        "primary-100": "#e8e9ff",
        "primary-200": "#cbceff",
        "primary-300": "#b1b5fc",
        "primary-400": "#8f94f4",
        "primary-500": "#7379f1",
        "primary-600": "#5c61c1",
        "primary-700": "#3f449f",
        "primary-800": "#292d7b",
        "primary-900": "#1d2163",
        "slate-50": "#f6f8fb",
        "slate-100": "#eef1f7",
        "slate-200": "#e2e6ee",
        "slate-300": "#cfd4dd",
        "slate-400": "#bbc2ce",
        "slate-500": "#9da6b6",
        "slate-600": "#8690a1",
        "slate-700": "#5f6b80",
        "slate-800": "#394456",
        "slate-900": "#101828",
        "brand-chartreuse": "#e0e738",
        "brand-canary": "#f0d943",
        "brand-tomato": "#e6540e",
        "brand-orchid": "#f1cde1",
        "brand-turquoise": "#05d7bf",
        "brand-phthalo": "#1b39c6",
        "error-50": "#fef3f2",
        "error-100": "#fee4e2",
        "error-200": "#fecdca",
        "error-300": "#fda29b",
        "error-400": "#f97066",
        "error-500": "#f04438",
        "error-600": "#d92d20",
        "error-700": "#b42318",
        "error-800": "#912018",
        "error-900": "#7a271a",
        "basic-black": "#000000"
      },
      /** Typography configuration */
      fontSize: {
        // Heading sizes
        'heading-1': ['3rem', { // Figma: 48px
          lineHeight: '1.25',
          fontWeight: '600',
        }],
        'heading-2': ['2.5rem', { // Figma: 40px
          lineHeight: '1.25',
          fontWeight: '600',
        }],
        'heading-3': ['1.875rem', { // Figma: 30px
          lineHeight: '1.27',
          fontWeight: '600',
        }],
        'heading-4': ['1.5rem', { // Figma: 24px
          lineHeight: '1.25',
          fontWeight: '600',
        }],

        // Text sizes
        'text-xl': ['1.25rem', { // Figma: 20px
          lineHeight: '1.5',
          fontWeight: '400',
        }],
        'text-l': ['1.125rem', { // Figma: 18px
          lineHeight: '1.56',
          // fontWeight: '400',
        }],
        'text-m': ['1rem', { // Figma: 16px
          lineHeight: '1.5',
          fontWeight: '400',
        }],
        'text-s': ['0.875rem', { // Figma: 14px
          lineHeight: '1.43',
          fontWeight: '400',
        }],
        'text-xs': ['0.75rem', { // Figma: 12px
          lineHeight: '1.5',
          fontWeight: '400',
        }],
      },

      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        inter: ['Inter', 'sans-serif'],
      },

      fontWeight: {
        regular: '400',
        medium: '500',
        semibold: '600',
        bold: '700',
      }
    }
  },
  plugins: [require("tailwindcss-animate")],
};



