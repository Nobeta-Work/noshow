import { createApp } from 'vue'

import App from './App.vue'
import router from './router'
import { pinia } from './stores/pinia'
import { initializeTheme } from './composables/useTheme'

// 导入 Tailwind CSS 样式
import './assets/styles/main.css'

initializeTheme()

const app = createApp(App)

app.use(pinia)
app.use(router)

app.mount('#app')
