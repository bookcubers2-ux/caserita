import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'caserita.svg'],
      manifest: {
        name: 'Caserita · Comida del día con descuento en Santa Cruz',
        short_name: 'Caserita',
        description:
          'Comida del día que sobró en buen estado, con descuento y cerca de ti en Santa Cruz de la Sierra. Ves qué es, reservas y recoges.',
        lang: 'es-BO',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFF7EA',
        theme_color: '#167A3C',
        categories: ['food', 'shopping', 'lifestyle'],
        icons: [
          { src: '/pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/pwa-512.png', sizes: '512x512', type: 'image/png' },
          {
            src: '/pwa-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
        shortcuts: [
          { name: 'Ver el mapa', url: '/mapa' },
          { name: 'Mis pedidos', url: '/pedidos' },
        ],
      },
      workbox: {
        // Las fotos no se bajan todas al instalar: cada una se guarda la primera vez que se ve.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // Lo que casi nadie abre no se baja al instalar: el mapa (pesa más que toda la app), la práctica y
        // las pantallas del equipo. Cada uno se guarda la primera vez que se usa.
        globIgnores: ['actualizar.js', '**/{Mapa,MapaReal,maplibre,localApi,Cuentas,Caseras}*'],
        cleanupOutdatedCaches: true,
        importScripts: ['/actualizar.js'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/(Mapa|maplibre|localApi|Cuentas|Caseras)/.test(url.pathname),
            handler: 'CacheFirst',
            options: { cacheName: 'mapa-motor', expiration: { maxEntries: 12 } },
          },
          {
            // Dice en qué dirección están los trozos de esta semana: sale el guardado y se renueva por detrás.
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\/planet$/i,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'mapa-indice' },
          },
          {
            // Trozos y letras del mapa: con mala señal, lo que ya se vio sigue ahí.
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\/.+/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'mapa-trozos',
              expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
          {
            // Fotos de archivo de la app: sale la guardada y se renueva por detrás.
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith('/img/'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'fotos-app', expiration: { maxEntries: 40 } },
          },
          {
            // Fotos que subió un negocio: cada una tiene su propio número y nunca cambia.
            urlPattern: ({ url }) => url.pathname.startsWith('/api/fotos/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'fotos-negocios',
              expiration: { maxEntries: 150, maxAgeSeconds: 60 * 60 * 24 * 30 },
              cacheableResponse: { statuses: [200] },
            },
          },
          // El resto de la API no se guarda aquí: la app tiene su propia copia de lo último que
          // vio y dice de qué hora es. Una respuesta vieja servida como nueva sería mentir.
        ],
      },
      devOptions: { enabled: false },
    }),
  ],
  server: {
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
  preview: {
    proxy: {
      '/api': { target: 'http://localhost:3001', changeOrigin: true },
    },
  },
})
