/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFileSync, existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

/**
 * The production bundle ships a strict Content-Security-Policy. It is added at
 * build time only, because the dev server needs inline scripts for hot reload.
 */
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"

const cspPlugin = (): Plugin => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: (html) => ({
    html,
    tags: [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
        injectTo: 'head-prepend',
      },
    ],
  }),
})

/**
 * Static hosts have no server-side routing. Serving a copy of index.html as
 * 404.html lets a deep link such as /app/admin load the app, which then
 * routes on the client.
 */
const spaFallbackPlugin = (): Plugin => ({
  name: 'spa-fallback',
  apply: 'build',
  closeBundle() {
    const index = fileURLToPath(new URL('./dist/index.html', import.meta.url))
    if (existsSync(index)) copyFileSync(index, fileURLToPath(new URL('./dist/404.html', import.meta.url)))
  },
})

export default defineConfig({
  // Set VITE_BASE to "/<repo>/" when the site is served from a sub-path.
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss(), cspPlugin(), spaFallbackPlugin()],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  server: { port: 5173, strictPort: false },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          charts: ['recharts'],
          react: ['react', 'react-dom', 'react-router-dom'],
        },
      },
    },
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
