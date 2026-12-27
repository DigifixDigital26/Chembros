/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          red: '#C62828',
          'red-hover': '#A61E1E',
          'light-red': '#FF6B70',
          navy: '#1B2A41',
          'navy-hover': '#131F30',
          orange: '#C55A11',
          'orange-hover': '#A94B0D',
          charcoal: '#1B2A41',
          slate: '#4A5565',
          bg: '#F1F4F8'
        },
        navy: '#1B2A41',
        'light-gray': '#F1F4F8',
        'action-orange': '#C55A11',
        blue: {
          corporate: '#D7262E',
          hover: '#B81D24'
        },
        surface: {
          white: '#FFFFFF',
          grey: '#F4F5F7'
        },
        border: {
          subtle: '#E2E5EB'
        },
        ink: {
          primary: '#1F2430',
          secondary: '#5B6270'
        },
        teal: {
          accent: '#D7262E'
        }
      },
      fontFamily: {
        sans: ['Inter', 'Arial', 'sans-serif'],
        display: ['Sora', 'Inter', 'Arial', 'sans-serif']
      },
      boxShadow: {
        subtle: '0 1px 3px rgba(31, 36, 48, 0.06)',
        card: '0 4px 12px rgba(31, 36, 48, 0.08)'
      }
    }
  },
  plugins: []
};
