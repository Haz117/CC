/* Se carga dentro del service worker de la PWA (vite.config.js → workbox.importScripts).
   - push: avisos que manda el servidor (función avisos-push) aunque el panel esté cerrado.
     Llegan como {tag, titulo, texto, path}.
   - Al tocar una notificación del panel: enfoca la ventana abierta y la lleva a la pantalla del aviso,
     o abre una nueva si no hay ninguna. */
self.addEventListener('push', (event) => {
  let aviso = {}
  try { aviso = event.data ? event.data.json() : {} } catch { aviso = { texto: event.data?.text() } }
  event.waitUntil(self.registration.showNotification(aviso.titulo || 'Cremerías', {
    body: aviso.texto || 'Hay un aviso nuevo en el panel',
    tag: aviso.tag || 'aviso',
    renotify: true,
    data: { path: aviso.path || '/dashboard' },
    icon: '/icon-192.png',
    badge: '/icon-192.png',
  }))
})

self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  const destino = new URL(event.notification.data?.path || '/', self.location.origin).href
  event.waitUntil((async () => {
    const ventanas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    const abierta = ventanas.find(v => new URL(v.url).origin === self.location.origin)
    if (abierta) {
      await abierta.focus()
      if ('navigate' in abierta) await abierta.navigate(destino)
      return
    }
    await self.clients.openWindow(destino)
  })())
})
