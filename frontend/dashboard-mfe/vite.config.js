import federation from '@originjs/vite-plugin-federation'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [
      react(),
      federation({
        name: 'dashboard-mfe',
        filename: 'remoteEntry.js',
        exposes: {
          './Overview': './src/modules/overview/DashboardApp.jsx',
          './ActivityLogs': './src/modules/logs/ActivityLogApp.jsx',
        },
        shared: ['react', 'react-dom', 'react-router-dom']
      })
    ],
    server: {
      cors: {
        origin: env.VITE_CORS_ALLOWED_ORIGINS ? env.VITE_CORS_ALLOWED_ORIGINS.split(',') : true
      }
    },
    build: {
      modulePreload: false,
      target: 'esnext',
      minify: false,
      cssCodeSplit: false
    }
  }
})
