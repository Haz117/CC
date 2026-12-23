/* Se carga dentro del service worker de la PWA (vite.config.js → workbox.importScripts).
   Al tocar una notificación del panel: enfoca la ventana abierta y la lleva a la pantalla del aviso,
   o abre una nueva si no hay ninguna. */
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
