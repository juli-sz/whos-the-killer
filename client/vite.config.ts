import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// GH_PAGES_BASE lo define únicamente el workflow de GitHub Pages (deploy-pages.yml),
// ya que ahí el sitio se sirve desde /<repo>/ en vez de la raíz del dominio.
const base = process.env.GH_PAGES_BASE || '/'

// https://vite.dev/config/
export default defineConfig({
  base,
  plugins: [react(),
    tailwindcss(),
  ],
})
