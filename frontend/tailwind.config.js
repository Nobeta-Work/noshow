/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{vue,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      // 扩展字体配置（英文优先 Agbalumo，中文 ZCOOL KuaiLe）
      fontFamily: {
        'serif': ['Agbalumo', 'ZCOOL KuaiLe', 'Noto Serif SC', 'serif'],
        'sans': ['Agbalumo', 'ZCOOL KuaiLe', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
