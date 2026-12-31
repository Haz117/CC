/* Base de la capa de datos: errores legibles, paginación y modo demostración.
   La web es de consulta: aquí solo hay lecturas (más `vincular_usuario`, que la guía permite al administrador). */

/* ── Modo demostración ───────────────────────────────────────
   Con un perfil de demostración activo, las funciones de src/api regresan datos de ejemplo
   (src/api/demo.js) con la misma forma que la base, sin tocar Supabase. */
let perfilDemo = null

export const esDemo        = () => perfilDemo !== null
export const fijarDemo     = (perfil) => { perfilDemo = perfil; limpiarCache() }
export const demo          = () => import('./demo')

/* ── Errores ─────────────────────────────────────────────── */
export class ErrorDatos extends Error {
  constructor(mensaje, codigo) {
    super(mensaje)
    this.name = 'ErrorDatos'
    this.codigo = codigo
  }
}

// `status`: lo que contestó el servicio. Un 502 sin texto (los conteos no traen cuerpo) es la nube caída, no un permiso.
export function aErrorDatos(error, status) {
  const texto = error?.message || ''
  if (error?.code === '42501')
    return new ErrorDatos('Tu rol no tiene permiso para hacer esto.', error.code)
  if (error?.code === 'PGRST301' || /jwt/i.test(texto))
    return new ErrorDatos('Tu sesión expiró. Vuelve a iniciar sesión.', 'SESION')
  // Tabla, vista o función que la base todavía no tiene (las de ruta llegan con la migración de venta en ruta)
  if (['PGRST205', 'PGRST202', '42P01', '42883'].includes(error?.code))
    return new ErrorDatos('La nube todavía no tiene lo necesario para esta pantalla. Avisa a quien les da soporte.', 'SIN_TABLAS')
  if (error?.code === '57014')
    return new ErrorDatos('La nube tardó demasiado. Elige menos días o una sola sucursal y vuelve a intentar.', error.code)
  if (/failed to (fetch|send a request)|networkerror|load failed|aborterror/i.test(texto))
    return new ErrorDatos('No se pudo conectar. Revisa tu conexión a internet.', 'RED')
  // Una página de error del servicio (502, 504) en lugar de datos: es como no tener conexión
  if ((status >= 502 && status <= 504) || /<html|<!doctype|bad gateway|gateway time-?out|service unavailable/i.test(texto))
    return new ErrorDatos('La nube no respondió. Inténtalo de nuevo en un momento.', 'RED')
  return new ErrorDatos(texto || 'No se pudieron consultar los datos.', error?.code)
}

// Espera una consulta de supabase-js y regresa sus filas, o lanza un error legible.
export async function filas(consulta) {
  const { data, error, status } = await consulta
  if (error) throw aErrorDatos(error, status)
  return data ?? []
}

// Solo se perdona que la nube todavía no tenga la tabla o la función. Si no contesta, se dice: antes se tomaba
// como «no hay nada pendiente» y los avisos desaparecían.
export const siExiste = (promesa) => Promise.resolve(promesa).catch(error => {
  if (error?.codigo === 'SIN_TABLAS') return null
  throw error
})

/* ── Paginación ──────────────────────────────────────────────
   La API regresa máximo 1,000 filas por petición: las listas largas se paginan siempre. */
const PAGINA = 1000

// Trae todas las filas de una consulta. `crear(opciones)` debe regresar una consulta nueva y ordenada.
// Se detiene en `tope` filas y lo avisa en `truncado`, para no sumar decenas de miles en el navegador.
// Lo que se trae es lo más reciente: ver `soloLoCargado` en lib/calculos.js.
// Donde cada renglón cuenta (existencias, mínimos) no hay tope: con `SIN_TOPE` se traen todos. Cortadas, los últimos
// productos salían en cero aunque sí hubiera, y nadie se enteraba.
export const SIN_TOPE = { tope: Infinity }
export async function traerTodo(crear, { tope = 20000 } = {}) {
  const { data, error, count, status } = await crear({ count: 'exact' }).range(0, PAGINA - 1)
  if (error) throw aErrorDatos(error, status)

  const total = count ?? data.length
  const limite = Math.min(total, tope)
  const rangos = []
  for (let desde = PAGINA; desde < limite; desde += PAGINA) {
    rangos.push([desde, Math.min(desde + PAGINA, limite) - 1])
  }

  const todas = [...data]
  for (let i = 0; i < rangos.length; i += 4) {
    const lote = await Promise.all(rangos.slice(i, i + 4).map(([a, b]) => filas(crear().range(a, b))))
    lote.forEach(pagina => todas.push(...pagina))
  }

  // Si entran filas nuevas mientras se pagina, alguna puede repetirse entre páginas.
  const vistas = new Set()
  const unicas = todas.filter(f => {
    if (f.id == null) return true
    if (vistas.has(f.id)) return false
    vistas.add(f.id)
    return true
  })

  return { filas: unicas, total, truncado: total > limite }
}

/* ── Caché corto para catálogos que casi no cambian (sucursales) ── */
const cache = new Map()

export function conCache(clave, ms, consultar) {
  const guardado = cache.get(clave)
  if (guardado && Date.now() - guardado.en < ms) return guardado.promesa
  const promesa = consultar().catch(error => { cache.delete(clave); throw error })
  cache.set(clave, { promesa, en: Date.now() })
  return promesa
}

export const limpiarCache = () => cache.clear()
// «Actualizar» trae todo de nuevo, también lo que se guarda un rato
if (typeof window !== 'undefined') window.addEventListener?.('app:refrescar', limpiarCache)
