import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, aErrorDatos } from './fuente'
import { LLAVE_PUBLICA_PUSH, llaveABytes, mismaLlave, datosSuscripcion } from '../lib/push'

/* Avisos push del administrador: el equipo se suscribe en el navegador y se registra en la base
   (push_suscribir). La base revisa cada 5 minutos y la función avisos-push los manda. */

export const soportaPush = () =>
  typeof window !== 'undefined' && 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && !esDemo()

// El service worker de la PWA (solo existe en la versión publicada, no en desarrollo).
async function registroSW() {
  const registro = await navigator.serviceWorker.getRegistration()
  if (!registro) throw new Error('Sin service worker')
  return registro
}

// La suscripción que este equipo ya registró: si la nube ya no la tiene, es que alguien lo quitó desde el panel.
const REGISTRADA = 'push:registrada'
export class EquipoQuitado extends Error {}

async function loQuitaron(sub) {
  if (!sub || localStorage.getItem(REGISTRADA) !== sub.endpoint) return false
  const equipos = await filas(supabase.rpc('push_equipos', { p_endpoint: sub.endpoint }))
  return !equipos.some(e => e.es_este)
}

// Suscribe este equipo (o renueva la suscripción) y lo registra en la base.
// `alAbrir`: se renueva solo al abrir el panel. Si lo quitaron no se vuelve a apuntar: hay que activarlo a mano.
export async function suscribirEsteEquipo({ alAbrir = false } = {}) {
  const registro = await registroSW()
  let sub = await registro.pushManager.getSubscription()
  if (alAbrir && await loQuitaron(sub)) {
    localStorage.removeItem(REGISTRADA)
    await sub.unsubscribe()
    throw new EquipoQuitado('Quitaron este equipo de los avisos')
  }
  if (sub && !mismaLlave(sub.options?.applicationServerKey)) { await sub.unsubscribe(); sub = null }
  if (!sub) sub = await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: llaveABytes(LLAVE_PUBLICA_PUSH) })
  const { error } = await supabase.rpc('push_suscribir', datosSuscripcion(sub.toJSON(), navigator.userAgent))
  if (error) throw error
  localStorage.setItem(REGISTRADA, sub.endpoint)
}

// Deja de mandar avisos a este equipo (en la base y en el navegador). No falla si ya no estaba.
// Espera como mucho 3 s: sin internet no debe detener el cierre de sesión.
export function olvidarEsteEquipo() {
  if (!soportaPush()) return Promise.resolve()
  return Promise.race([olvidar(), new Promise(listo => setTimeout(listo, 3000))])
}

async function olvidar() {
  try {
    const sub = await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()
    if (!sub) return
    await supabase.rpc('push_desuscribir', { p_endpoint: sub.endpoint })
    localStorage.removeItem(REGISTRADA)
    await sub.unsubscribe()
  } catch { /* sin conexión: el servidor la da de baja sola cuando el navegador la rechace */ }
}

// Manda un aviso de prueba a los equipos del administrador de la sesión.
export async function probarAvisosPush() {
  const { error } = await supabase.functions.invoke('avisos-push', { body: { prueba: true } })
  if (error) throw error
}

// Equipos (de cualquier administrador) que reciben los avisos; "es_este" marca el equipo desde donde se ve.
export async function listarEquiposPush() {
  if (esDemo()) return (await demo()).listarEquiposPush()
  let endpoint = null
  try { endpoint = (await (await navigator.serviceWorker?.getRegistration())?.pushManager?.getSubscription())?.endpoint ?? null } catch { /* sin push */ }
  return filas(supabase.rpc('push_equipos', { p_endpoint: endpoint }))
}

// Deja de mandar avisos a otro equipo (p. ej. un teléfono perdido).
export async function quitarEquipoPush(id) {
  if (esDemo()) return (await demo()).quitarEquipoPush(id)
  const { error } = await supabase.rpc('push_quitar', { p_id: id })
  if (error) throw aErrorDatos(error)
}
