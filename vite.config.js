import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  define: { 'import.meta.env.VITE_META_PIXEL_ID': JSON.stringify(process.env.META_PIXEL_ID?.trim() || '') },
  plugins: [react()],
})
