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

// Avisos al celular: llegan aunque la app esté cerrada. El servidor manda { titulo, texto, url, etiqueta }.
self.addEventListener('push', (evento) => {
  let aviso = {}
  try {
    aviso = evento.data ? evento.data.json() : {}
  } catch {
    aviso = { texto: evento.data ? evento.data.text() : '' }
  }
  // Si la app está abierta, que se ponga al día en el acto.
  const contar = self.clients
    .matchAll({ type: 'window', includeUncontrolled: true })
    .then((ventanas) => ventanas.forEach((v) => v.postMessage({ tipo: 'aviso' })))
    .catch(() => {})
  evento.waitUntil(Promise.all([
    contar,
    self.registration.showNotification(aviso.titulo || 'Caserita', {
      body: aviso.texto || '',
      icon: '/pwa-192.png',
      badge: '/insignia.png',
      lang: 'es',
      // Con la misma etiqueta, el aviso nuevo reemplaza al anterior del mismo pedido en vez de amontonarse.
      tag: aviso.etiqueta || undefined,
      renotify: Boolean(aviso.etiqueta),
      vibrate: [200, 100, 200],
      data: { url: aviso.url || '/' },
    }),
  ]))
})

// Al tocarlo: si Caserita ya está abierta se usa esa ventana; si no, se abre en la pantalla del aviso.
self.addEventListener('notificationclick', (evento) => {
  evento.notification.close()
  const url = new URL((evento.notification.data && evento.notification.data.url) || '/', self.location.origin).href
  evento.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((ventanas) => {
      const abierta = ventanas.find((v) => new URL(v.url).origin === self.location.origin)
      if (!abierta) return self.clients.openWindow(url)
      return abierta
        .focus()
        .then((v) => (v || abierta).navigate(url))
        .catch(() => self.clients.openWindow(url))
    }),
  )
})
