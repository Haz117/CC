import { supabase } from '../lib/supabase'
import { esDemo, ErrorDatos, aErrorDatos } from './fuente'

/* App de los choferes (Android) para descargar. Vive en Storage de Supabase, bucket público `apps`:
     choferes/ultima.json   la versión vigente: { version, archivo, notas, publicada_en, tamano_bytes }
     choferes/<archivo>.apk
   Cualquiera con el enlace la descarga (la página /descargas no pide sesión); solo una persona
   administradora publica versiones (lo revisa la base). */

const BUCKET = 'apps'
const CARPETA = 'choferes'

const urlPublica = (ruta) => supabase.storage.from(BUCKET).getPublicUrl(ruta).data.publicUrl

// Versión vigente, o null si todavía no se ha publicado ninguna.
export async function obtenerAppChoferes() {
  if (esDemo()) {
    return { version: '1.4.0', archivo: 'cremeria-ruta-1.4.0.apk', notas: 'Chequeo del vehículo al salir y PIN por persona.',
      publicada_en: new Date(Date.now() - 3 * 86400000).toISOString(), tamano_bytes: 28_400_000, url: '#' }
  }
  if (!supabase) throw new ErrorDatos('Esta página no está conectada a la nube.', 'CONFIG')
  // Sin caché: si se acaba de publicar una versión, que se vea ya
  const respuesta = await fetch(`${urlPublica(`${CARPETA}/ultima.json`)}?t=${Date.now()}`, { cache: 'no-store' })
    .catch(() => { throw new ErrorDatos('No se pudo conectar. Revisa tu conexión a internet.', 'RED') })
  if (respuesta.status === 400 || respuesta.status === 404) return null
  if (!respuesta.ok) throw new ErrorDatos('No se pudo consultar la versión de la app.', String(respuesta.status))
  const datos = await respuesta.json()
  return { ...datos, url: urlPublica(`${CARPETA}/${datos.archivo}`) }
}

// Sube el APK y lo deja como la versión vigente. Solo administrador.
export async function publicarAppChoferes({ archivo, version, notas }) {
  const v = String(version ?? '').trim()
  if (!/^\d+(\.\d+){0,3}$/.test(v)) throw new ErrorDatos('La versión son números separados por puntos, por ejemplo 1.4.0.')
  if (!archivo || !/\.apk$/i.test(archivo.name)) throw new ErrorDatos('Elige el archivo .apk de la app.')
  if (esDemo()) return
  const nombre = `cremeria-ruta-${v}.apk`
  const subida = await supabase.storage.from(BUCKET)
    .upload(`${CARPETA}/${nombre}`, archivo, { contentType: 'application/vnd.android.package-archive', upsert: true })
  if (subida.error) throw errorStorage(subida.error)
  const ficha = { version: v, archivo: nombre, notas: String(notas ?? '').trim() || null, publicada_en: new Date().toISOString(), tamano_bytes: archivo.size }
  const indice = await supabase.storage.from(BUCKET)
    .upload(`${CARPETA}/ultima.json`, new Blob([JSON.stringify(ficha)], { type: 'application/json' }), { contentType: 'application/json', upsert: true, cacheControl: '0' })
  if (indice.error) throw errorStorage(indice.error)
}

function errorStorage(error) {
  const texto = error?.message ?? ''
  if (/row-level security|unauthorized|403/i.test(texto)) return new ErrorDatos('Solo el administrador puede publicar la app.', '42501')
  if (/exceeded|too large|413/i.test(texto)) return new ErrorDatos('El archivo es demasiado grande (máximo 100 MB).', '413')
  if (/bucket not found/i.test(texto)) return new ErrorDatos('No se pudo publicar: a la nube le falta el espacio para la app. Avisa a quien les da soporte.', 'SIN_TABLAS')
  return aErrorDatos(error)
}
