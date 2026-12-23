// Copia en el equipo de lo último que llegó de cada consulta (IndexedDB).
// Sirve para dos cosas en el teléfono:
//   * Sin señal, la pantalla muestra lo último que se vio, con su hora, en lugar de un error.
//   * Al abrir una pantalla, se ve al instante lo de la vez pasada mientras llega lo nuevo.
// Solo guarda mientras hay una persona con sesión (fijarDueno) y se borra completa al cerrar sesión:
// el panel puede abrirse en una computadora compartida.

const BASE = 'panel-copias'
const ALMACEN = 'consultas'
const MAXIMO = 150                    // consultas guardadas; las más viejas se van
const VIGENCIA = 7 * 24 * 3600 * 1000 // una copia de hace más de una semana ya no sirve

let dueno = null
let abierta = null

export const fijarDueno = (id) => { dueno = id ?? null }

function abrir() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null)
  abierta ??= new Promise((resolve) => {
    const pedido = indexedDB.open(BASE, 1)
    pedido.onupgradeneeded = () => pedido.result.createObjectStore(ALMACEN)
    pedido.onsuccess = () => resolve(pedido.result)
    pedido.onerror = () => resolve(null) // navegación privada sin almacenamiento: simplemente no hay copias
  })
  return abierta
}

function operar(modo, hacer) {
  return abrir().then(db => db && new Promise((resolve) => {
    try {
      const tx = db.transaction(ALMACEN, modo)
      const pedido = hacer(tx.objectStore(ALMACEN))
      tx.oncomplete = () => resolve(pedido?.result)
      tx.onerror = tx.onabort = () => resolve(undefined)
    } catch { resolve(undefined) }
  }))
}

// Hash corto y estable (FNV-1a) para que la llave no cargue el texto completo de la consulta.
export function hash(texto) {
  let h = 0x811c9dc5
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return (h >>> 0).toString(36)
}

// La llave dice de quién es la copia, de qué consulta y con qué filtros.
export const llaveCopia = (consulta, filtros) => (dueno ? `${dueno}|${hash(consulta)}|${filtros}` : null)

export async function leerCopia(llave) {
  if (!llave || !llave.startsWith(`${dueno}|`)) return null
  const copia = await operar('readonly', almacen => almacen.get(llave))
  if (!copia || Date.now() - copia.en > VIGENCIA) return null
  return copia
}

export async function guardarCopia(llave, datos) {
  if (!llave || !llave.startsWith(`${dueno}|`)) return
  await operar('readwrite', almacen => almacen.put({ datos, en: Date.now() }, llave))
  podar()
}

let podando = null
function podar() {
  podando ??= setTimeout(async () => {
    podando = null
    const todas = await operar('readonly', almacen => almacen.getAll())
    const llaves = await operar('readonly', almacen => almacen.getAllKeys())
    if (!todas || !llaves || todas.length <= MAXIMO) return
    const sobran = llaves.map((llave, i) => [llave, todas[i].en]).sort((a, b) => a[1] - b[1]).slice(0, todas.length - MAXIMO)
    await operar('readwrite', almacen => { sobran.forEach(([llave]) => almacen.delete(llave)) })
  }, 5000)
}

export async function borrarCopias() {
  dueno = null
  await operar('readwrite', almacen => almacen.clear())
}
