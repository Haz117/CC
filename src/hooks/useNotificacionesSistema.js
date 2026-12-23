import { useCallback, useEffect, useRef, useState } from 'react'
import { usePersistedState } from './usePersistedState'
import { porNotificar } from '../lib/notificaciones'

/* Notificaciones del sistema (las del teléfono o la computadora) para los avisos urgentes de la
   campana, mientras el panel está abierto aunque esté minimizado o en otra pestaña.
   - Solo avisos tipo 'error' (falla crítica, sin señal, envíos con error, cortes con diferencia…).
   - Solo cuando la página no se está viendo: si se ve, la campana ya basta.
   - Avisa cuando un aviso aparece o su número cambia, no cada vez que se recarga.
   - Se muestran con el service worker de la PWA (en Android es la única forma); al tocarlas se abre
     la pantalla del aviso (public/sw-notificaciones.js).
   Con la app cerrada no llegan: eso necesita notificaciones push desde el servidor. */

export const soportaNotificaciones = () => typeof window !== 'undefined' && 'Notification' in window

async function mostrar({ id, texto, path }) {
  const opciones = { body: texto, tag: id, data: { path }, icon: '/icon-192.png', badge: '/icon-192.png', renotify: true }
  try {
    const registro = await navigator.serviceWorker?.getRegistration()
    if (registro) { await registro.showNotification('Cremerías', opciones); return }
  } catch { /* sin service worker: va directo */ }
  const n = new Notification('Cremerías', opciones)
  n.onclick = () => { window.focus(); window.location.assign(path); n.close() }
}

export function useNotificacionesSistema(avisos, listo = true) {
  const [activas, setActivas] = usePersistedState('notificaciones:activas', false)
  const [permiso, setPermiso] = useState(() => (soportaNotificaciones() ? Notification.permission : 'unsupported'))
  const vistos = useRef(null) // id → texto ya conocido

  useEffect(() => {
    if (!listo) return // sin datos todavía: la lista vacía no cuenta como "lo que había"
    const { ahora, nuevos } = porNotificar(vistos.current, avisos)
    vistos.current = ahora
    if (!activas || permiso !== 'granted' || document.visibilityState === 'visible') return
    nuevos.forEach(mostrar)
  }, [avisos, listo, activas, permiso])

  const activar = useCallback(async () => {
    if (!soportaNotificaciones()) return 'unsupported'
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
    setPermiso(p)
    setActivas(p === 'granted')
    if (p === 'granted') mostrar({ id: 'prueba', texto: 'Listo: aquí te avisaremos de lo urgente aunque el panel esté minimizado.', path: '/dashboard' })
    return p
  }, [setActivas])

  const desactivar = useCallback(() => setActivas(false), [setActivas])

  return { activas: activas && permiso === 'granted', permiso, activar, desactivar }
}
