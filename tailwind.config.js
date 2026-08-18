/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#0c0d10',
        sidebar: '#111216',
        panel: '#16181d',
        bubble: '#2a3140',
        line: 'rgba(255,255,255,0.08)',
        accent: {
          DEFAULT: '#d97757',
          soft: 'rgba(217,119,87,0.16)',
        },
      },
      fontFamily: {
        sans: [
          'ui-sans-serif',
          'system-ui',
          '-apple-system',
          'Segoe UI',
          'PingFang SC',
          'Hiragino Sans GB',
          'Microsoft YaHei',
          'sans-serif',
        ],
      },
      boxShadow: {
        input: '0 0 0 1px rgba(255,255,255,0.08), 0 18px 50px rgba(0,0,0,0.35)',
      },
      transitionTimingFunction: {
        chat: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
      },
    },
  },
  plugins: [],
}
