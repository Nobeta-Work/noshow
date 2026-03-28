/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // 使用 class 策略来切换暗色模式
  theme: {
    extend: {
      // 扩展字体配置
      fontFamily: {
        'serif': ['Noto Serif SC', 'Playfair Display', 'serif'],
        'sans': ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      // 扩展颜色配置
      colors: {
        light: {
          bg: '#F8F9FA',
          text: '#1D1D1F',
        },
        dark: {
          bg: '#050505',
          text: '#F5F5F7',
        },
      },
    },
  },
  plugins: [],
}
