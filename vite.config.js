import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import login from './api/login.js'
import logout from './api/logout.js'
import session from './api/session.js'

export default defineConfig(({ mode }) => {
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''))
  return {
    plugins: [
      vue(),
      {
        name: 'local-auth-functions',
        configureServer(server) {
          server.middlewares.use('/api/login', login)
          server.middlewares.use('/api/logout', logout)
          server.middlewares.use('/api/session', session)
        }
      }
    ]
  }
})
