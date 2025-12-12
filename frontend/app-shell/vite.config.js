import federation from '@originjs/vite-plugin-federation'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  
  return {
    plugins: [
      react(),
      federation({
        name: 'app-shell',
        remotes: {
          iamApp: 'http://localhost:3001/assets/remoteEntry.js',
          dashboardApp: 'http://localhost:3002/assets/remoteEntry.js',
          kongManagerApp: 'http://localhost:3003/assets/remoteEntry.js',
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
