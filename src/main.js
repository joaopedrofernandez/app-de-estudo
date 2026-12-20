import { createApp } from 'vue'
import App from './App.vue'
import router from './router/index.js'
import './styles/variables.css'
import './styles/global.css'
import './styles/responsive.css'

createApp(App).use(router).mount('#app')

if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/service-worker.js').catch(() => {})
