import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/push-notifications': {
        target: 'https://dev-zone-streaming-panel.vercel.app',
        changeOrigin: true,
        secure: true,
      },
      '/alert': {
        target: 'https://dev-zone-streaming-panel.vercel.app',
        changeOrigin: true,
        secure: true,
      },
    },
  },
})
