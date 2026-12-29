import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'icon-192.png', 'icon-512.png'],
      manifest: {
        name: 'Cremería',
        short_name: 'Cremería',
        description: 'Sistema de administración para cadena de cremerías',
        theme_color: '#B45309',
        background_color: '#B45309',
        display: 'standalone',
        orientation: 'portrait-primary',
        scope: '/',
        start_url: '/',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
        ],
        categories: ['business', 'productivity'],
        shortcuts: [
          { name: 'Dashboard', url: '/dashboard', description: 'Panel principal' },
          { name: 'Ventas', url: '/ventas', description: 'Registro de ventas' },
          { name: 'Inventario', url: '/inventario', description: 'Control de inventario' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff2}'],
        // Las imágenes de arranque las guarda el iPhone por su cuenta, y solo la de su tamaño: no se bajan todas
        globIgnores: ['arranque/**'],
        // Al tocar una notificación del sistema, abre la pantalla del aviso (public/sw-notificaciones.js)
        importScripts: ['sw-notificaciones.js'],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        // React y Supabase casi nunca cambian: en archivos aparte, el navegador (y la PWA) los
        // conserva entre publicaciones y solo vuelve a bajar el código de la app.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/[\\/](react|react-dom|scheduler|react-router|react-router-dom)[\\/]/.test(id)) return 'react'
          if (/[\\/]@supabase[\\/]/.test(id)) return 'supabase'
          return undefined
        },
      },
    },
  },
})
