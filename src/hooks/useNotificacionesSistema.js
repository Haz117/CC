import { useCallback, useEffect, useRef, useState } from 'react'
import { usePersistedState } from './usePersistedState'
import { useAuth } from '../auth/contexto'
import { porNotificar, loQueNoMandaLaNube } from '../lib/notificaciones'
import toast from '../utils/toast'
import { soportaPush, EquipoQuitado, suscribirEsteEquipo, olvidarEsteEquipo, probarAvisosPush } from '../api/push'

/* Notificaciones del sistema (las del teléfono o la computadora) para los avisos urgentes de la campana.
   Dos formas, según el equipo:
   - Push (administradores, en la versión publicada): las manda el servidor cada 5 minutos aunque el panel
     esté cerrado (supabase/functions/avisos-push). El service worker las muestra (public/sw-notificaciones.js).
   - Locales (si push no se puede: iPhone sin instalar la app, modo demostración, no administrador): solo
     mientras el panel está abierto aunque esté minimizado.
   Con push, las locales solo dan lo que la nube todavía no manda, para no avisar dos veces lo mismo.
   Solo avisos tipo 'error' (falla crítica, sin señal, envíos con error, cortes con diferencia, mínimos). */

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
  const { perfil } = useAuth()
  const esAdmin = perfil?.rol === 'ADMINISTRADOR'
  const puedePush = soportaPush() && esAdmin
  const [activas, setActivas] = usePersistedState('notificaciones:activas', false)
  const [conPush, setConPush] = useState(false)
  const [permiso, setPermiso] = useState(() => (soportaNotificaciones() ? Notification.permission : 'unsupported'))
  const vistos = useRef(null) // id → texto ya conocido

  // Al abrir el panel: suscribe o renueva este equipo (el navegador puede cambiar la suscripción).
  // Si no se puede, quedan las locales. Si quien entra no es administrador, el equipo deja de recibir.
  useEffect(() => {
    let vigente = true
    if (!activas || permiso !== 'granted' || !puedePush) {
      setConPush(false)
      if (soportaPush() && perfil && !esAdmin) olvidarEsteEquipo()
      return
    }
    suscribirEsteEquipo({ alAbrir: true }).then(() => vigente && setConPush(true), (error) => {
      if (error instanceof EquipoQuitado) {
        setActivas(false)
        toast.warning('Este equipo ya no recibe avisos', 'Lo quitaron desde la campana, en «Equipos». Si lo sigues usando, toca «Activar» ahí mismo.')
      }
      if (vigente) setConPush(false)
    })
    return () => { vigente = false }
  }, [activas, permiso, puedePush, esAdmin, perfil, setActivas])

  useEffect(() => {
    if (!listo) return // sin datos todavía: la lista vacía no cuenta como "lo que había"
    const { ahora, nuevos } = porNotificar(vistos.current, avisos)
    vistos.current = ahora
    if (!activas || permiso !== 'granted' || document.visibilityState === 'visible') return
    ;(conPush ? loQueNoMandaLaNube(nuevos) : nuevos).forEach(mostrar)
  }, [avisos, listo, activas, conPush, permiso])

  const activar = useCallback(async () => {
    if (!soportaNotificaciones()) return 'unsupported'
    const p = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission
    setPermiso(p)
    setActivas(p === 'granted')
    if (p !== 'granted') return p
    if (puedePush) {
      let suscrito = false
      try {
        await suscribirEsteEquipo()
        suscrito = true
        setConPush(true)
        await probarAvisosPush() // la prueba llega por el mismo camino que los avisos de verdad
        return p
      } catch { if (!suscrito) setConPush(false) }
    }
    mostrar({ id: 'prueba', texto: 'Listo: aquí te avisaremos de lo urgente aunque el panel esté minimizado.', path: '/dashboard' })
    return p
  }, [puedePush, setActivas])

  const desactivar = useCallback(() => {
    setActivas(false)
    setConPush(false)
    return olvidarEsteEquipo()
  }, [setActivas])

  return { activas: activas && permiso === 'granted', conPush, permiso, activar, desactivar }
}
