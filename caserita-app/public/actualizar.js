// Lo carga el service worker (workbox.importScripts en vite.config.ts).
// Al publicar una versión nueva, quien ya tenía la app guardada abría una vez más la anterior:
// cuando la nueva queda lista, esto recarga las páginas que siguen con la vieja.
let habiaOtra = false

self.addEventListener('install', () => {
  habiaOtra = Boolean(self.registration.active)
})

self.addEventListener('activate', (evento) => {
  // Copias viejas de la API que guardaba una versión anterior: ya no se usan.
  evento.waitUntil(Promise.all(['api', 'api-1', 'api-2'].map((nombre) => caches.delete(nombre))))
  if (!habiaOtra) return // primera visita: ya está viendo la última
  evento.waitUntil(
    self.clients
      .claim()
      .then(() => self.clients.matchAll({ type: 'window' }))
      .then((paginas) => {
        // No se espera a navigate(): la recarga necesita que esta activación termine primero.
        for (const pagina of paginas) pagina.navigate(pagina.url).catch(() => {})
      }),
  )
})
