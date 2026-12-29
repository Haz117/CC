import { createClient } from '@supabase/supabase-js'
import { conLimiteDeEspera } from './limite'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

// La secret key / service_role se salta la seguridad por sucursal:
// nunca va en el navegador ni en el repositorio de la web.
function esLlaveSecreta(k) {
  if (k.startsWith('sb_secret_')) return true
  try {
    const payload = k.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
    return JSON.parse(atob(payload)).role === 'service_role'
  } catch {
    return false
  }
}

// Se lee antes de crear el cliente, que limpia la dirección: un enlace de recuperación ya vencido no decía nada
export const enlaceVencido = typeof window !== 'undefined' && /error_code=otp_expired|error=access_denied/.test(window.location?.hash ?? '')

export const errorConfiguracion = key && esLlaveSecreta(key)
  ? 'VITE_SUPABASE_PUBLISHABLE_KEY contiene una secret key (service_role). Cámbiala por la publishable key.'
  : null

export const supabaseConfigurado = Boolean(url && key) && !errorConfiguracion

/* ── Entrar con usuario y contraseña ─────────────────────────
   En pantalla se entra con usuario, pero Supabase Auth solo identifica cuentas por correo (rechaza
   lo que no lleve @). Por eso cada cuenta se crea en el panel con un correo interno, usuario@<dominio>,
   y la app lo arma sola: quien escribe "luis" entra como luis@cremerias.local.
   El dominio es interno a propósito: no recibe correo, así que nadie puede pedir un enlace de
   recuperación a nombre de otro. Se cambia con VITE_DOMINIO_USUARIOS. */
const dominioUsuarios = (import.meta.env.VITE_DOMINIO_USUARIOS?.trim().replace(/^@/, '') || 'cremerias.local').toLowerCase()

// Las cuentas de usuario llevan un correo que no existe: en pantalla se enseña solo el usuario.
export const esInterno = (correo) => Boolean(correo?.toLowerCase().endsWith(`@${dominioUsuarios}`))

// Correo interno con el que se le pregunta a Auth por un usuario.
export function aCorreo(usuario) {
  const texto = usuario.trim().toLowerCase()
  return texto.includes('@') ? texto : `${texto}@${dominioUsuarios}`
}

/* ── "Mantener sesión iniciada" ──────────────────────────────
   Marcado: la sesión se guarda en localStorage y sobrevive al cerrar el navegador.
   Sin marcar: va en sessionStorage y se pierde al cerrar la pestaña. */
const CLAVE_RECORDAR = 'cremeria-recordar-sesion'

export const getRecordarSesion = () => localStorage.getItem(CLAVE_RECORDAR) !== '0'
export const setRecordarSesion = (recordar) => localStorage.setItem(CLAVE_RECORDAR, recordar ? '1' : '0')

const almacenSesion = {
  getItem: (k) => localStorage.getItem(k) ?? sessionStorage.getItem(k),
  setItem: (k, v) => {
    const [destino, otro] = getRecordarSesion() ? [localStorage, sessionStorage] : [sessionStorage, localStorage]
    destino.setItem(k, v)
    otro.removeItem(k)
  },
  removeItem: (k) => {
    localStorage.removeItem(k)
    sessionStorage.removeItem(k)
  },
}

// La web habla con la API de Supabase (REST, Auth y Realtime); nunca directo a Postgres.
// La sesión dura 1 hora y supabase-js la renueva sola.
export const supabase = supabaseConfigurado
  ? createClient(url, key, {
      auth: { storage: almacenSesion },
      global: { fetch: conLimiteDeEspera((...a) => fetch(...a)) },
    })
  : null

// Quita la sesión de este equipo sin preguntarle a la nube (al salir sin internet).
export function olvidarSesion() {
  almacenSesion.removeItem(supabase.auth.storageKey)
}

// La sesión que sigue guardada en este equipo aunque ya haya vencido. Sin señal no se puede renovar, pero
// supabase-js no la borra: solo la quita cuando la nube la rechaza.
export function sesionEnElEquipo() {
  try {
    const s = JSON.parse(almacenSesion.getItem(supabase.auth.storageKey))
    return s?.user?.id ? s : null
  } catch { return null }
}
