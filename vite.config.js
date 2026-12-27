import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // No desenvolvimento a API roda à parte: npm run dev:api
  server: { proxy: { '/api': 'http://127.0.0.1:8799' } },
})
