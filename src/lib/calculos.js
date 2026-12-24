/* PostgREST no suma ni agrupa: los totales se calculan aquí, con las filas que llegan.
   Todo el dinero sigue en centavos; se convierte a pesos solo al mostrar. */
// Con extensión para que `node --test` pueda importar este módulo sin pasar por Vite.
import { diaLocal, diaCorto, inicioDelDia, sumarDias, pesos, pesosCorto } from '../utils/fmt.js'

const capital = (texto) => {
  const t = String(texto ?? '').replace(/_/g, ' ').toLowerCase()
  return t.charAt(0).toUpperCase() + t.slice(1)
}

/* ── Ventas ──────────────────────────────────────────────── */
// Las ventas canceladas siguen en `ventas` con estado = 'CANCELADA': se excluyen de los totales.
export const esCompletada = (venta) => venta.estado === 'COMPLETADA'
export const esCancelada  = (venta) => venta.estado === 'CANCELADA'

export const etiquetaEstado = (estado) => capital(estado) || '—'
// Códigos de la base para la gente: 'VENTA_CANCELADA' → 'Venta cancelada'
export const etiquetaCodigo = (codigo) => capital(codigo) || '—'
export const colorEstado    = (estado) => ({ COMPLETADA: 'green', CANCELADA: 'red' })[estado] ?? 'amber'

const ETIQUETA_METODO = { EFECTIVO: 'Efectivo', TARJETA: 'Tarjeta', TRANSFERENCIA: 'Transferencia' }
const COLOR_METODO    = { EFECTIVO: '#047857', TARJETA: '#C2410C', TRANSFERENCIA: '#6D28D9' }
export const etiquetaMetodo = (metodo) => ETIQUETA_METODO[metodo] ?? capital(metodo)
export const colorMetodo    = (metodo) => COLOR_METODO[metodo] ?? '#627080'

// Un ticket puede pagarse con varios métodos.
export function metodoDeVenta(venta) {
  const metodos = [...new Set((venta.venta_pagos ?? []).map(p => p.metodo))]
  if (metodos.length === 0) return '—'
  return metodos.length > 1 ? 'Mixto' : etiquetaMetodo(metodos[0])
}

export function resumenVentas(ventas) {
  let completadas = 0, canceladas = 0, vendido = 0, cancelado = 0
  for (const v of ventas) {
    if (esCompletada(v)) { completadas++; vendido += v.total_centavos }
    else if (esCancelada(v)) { canceladas++; cancelado += v.total_centavos }
  }
  return {
    completadas, canceladas, vendido, cancelado,
    otras: ventas.length - completadas - canceladas,
    ticketPromedio: completadas ? Math.round(vendido / completadas) : 0,
  }
}

// Ventas completadas por día local, con los días sin venta en cero.
export function ventasPorDia(ventas, primerDia, ultimoDia) {
  const dias = new Map()
  const fin = inicioDelDia(ultimoDia)
  for (let d = inicioDelDia(primerDia); d <= fin; d = sumarDias(d, 1)) {
    dias.set(diaLocal(d), { dia: diaLocal(d), etiqueta: diaCorto(d), centavos: 0, tickets: 0 })
  }
  for (const v of ventas) {
    const dia = esCompletada(v) && dias.get(diaLocal(v.fecha))
    if (dia) { dia.centavos += v.total_centavos; dia.tickets++ }
  }
  return [...dias.values()].map(d => ({ ...d, total: d.centavos / 100 }))
}

// Ventas completadas de un día por hora local, de la primera a la última hora con venta.
export function ventasPorHora(ventas) {
  const horas = new Map()
  for (const v of ventas) {
    if (!esCompletada(v)) continue
    const h = new Date(v.fecha).getHours()
    const hora = horas.get(h) ?? { hora: h, centavos: 0, tickets: 0 }
    hora.centavos += v.total_centavos
    hora.tickets++
    horas.set(h, hora)
  }
  if (horas.size === 0) return []
  const lista = []
  for (let h = Math.min(...horas.keys()); h <= Math.max(...horas.keys()); h++) {
    const hora = horas.get(h) ?? { hora: h, centavos: 0, tickets: 0 }
    lista.push({ ...hora, etiqueta: `${String(h).padStart(2, '0')}:00`, total: hora.centavos / 100 })
  }
  return lista
}

// Por sucursal: Map sucursal_id → { centavos, tickets, canceladas }
export function ventasPorSucursal(ventas) {
  const mapa = new Map()
  for (const v of ventas) {
    const s = mapa.get(v.sucursal_id) ?? { sucursal_id: v.sucursal_id, centavos: 0, tickets: 0, canceladas: 0 }
    if (esCompletada(v)) { s.centavos += v.total_centavos; s.tickets++ }
    else if (esCancelada(v)) s.canceladas++
    mapa.set(v.sucursal_id, s)
  }
  return mapa
}

// Cobrado por método de pago en las ventas completadas, de mayor a menor.
export function pagosPorMetodo(ventas) {
  const mapa = new Map()
  for (const v of ventas) {
    if (!esCompletada(v)) continue
    for (const p of v.venta_pagos ?? []) {
      const m = mapa.get(p.metodo) ?? { metodo: p.metodo, centavos: 0, pagos: 0 }
      m.centavos += p.monto_centavos
      m.pagos++
      mapa.set(p.metodo, m)
    }
  }
  return [...mapa.values()].sort((a, b) => b.centavos - a.centavos)
}

// Cobrado en el tiempo por método, solo ventas completadas: por hora si es un solo día, si no por día
// (con los días sin cobro en cero). Cada renglón trae { etiqueta, [METODO]: pesos }; `metodos` va en
// orden fijo (efectivo, tarjeta, transferencia y luego los demás) para que cada uno conserve su color.
const ORDEN_METODOS = ['EFECTIVO', 'TARJETA', 'TRANSFERENCIA']
export function pagosEnElTiempo(ventas, primerDia, ultimoDia) {
  const porHora = primerDia === ultimoDia
  const grupos = new Map()
  if (!porHora) {
    const fin = inicioDelDia(ultimoDia)
    for (let d = inicioDelDia(primerDia); d <= fin; d = sumarDias(d, 1)) {
      grupos.set(diaLocal(d), { clave: diaLocal(d), etiqueta: diaCorto(d), centavos: {} })
    }
  }
  const metodos = new Set()
  for (const v of ventas) {
    if (!esCompletada(v)) continue
    const clave = porHora ? new Date(v.fecha).getHours() : diaLocal(v.fecha)
    if (!porHora && !grupos.has(clave)) continue
    const g = grupos.get(clave) ?? { clave, etiqueta: `${String(clave).padStart(2, '0')}:00`, centavos: {} }
    for (const p of v.venta_pagos ?? []) {
      metodos.add(p.metodo)
      g.centavos[p.metodo] = (g.centavos[p.metodo] ?? 0) + p.monto_centavos
    }
    grupos.set(clave, g)
  }
  // Por hora: de la primera a la última hora con cobro, sin huecos
  if (porHora && grupos.size) {
    for (let h = Math.min(...grupos.keys()); h <= Math.max(...grupos.keys()); h++) {
      if (!grupos.has(h)) grupos.set(h, { clave: h, etiqueta: `${String(h).padStart(2, '0')}:00`, centavos: {} })
    }
  }
  const orden = [...ORDEN_METODOS.filter(m => metodos.has(m)), ...[...metodos].filter(m => !ORDEN_METODOS.includes(m)).sort()]
  const filas = [...grupos.values()]
    .sort((a, b) => (a.clave < b.clave ? -1 : 1))
    .map(g => ({ clave: g.clave, etiqueta: g.etiqueta, ...Object.fromEntries(orden.map(m => [m, (g.centavos[m] ?? 0) / 100])) }))
  return { filas, metodos: orden, porHora }
}

/* ── Turnos de caja ──────────────────────────────────────── */
const esRetiro = (movimiento) => /RETIRO|SALIDA/i.test(movimiento.tipo ?? '')

export function movimientosDeTurno(turno) {
  let entradas = 0, retiros = 0
  for (const m of turno.movimientos_caja ?? []) {
    if (esRetiro(m)) retiros += m.monto_centavos
    else entradas += m.monto_centavos
  }
  return { entradas, retiros }
}

export const signoMovimiento = (movimiento) => (esRetiro(movimiento) ? -1 : 1)

// Cortes agrupados por quien atendió la caja: cuántos hizo, cuántos con faltante o sobrante
// y la diferencia neta (contado − esperado). Primero quien más faltante acumula.
export function diferenciasPorCajero(cortes, nombreDe = (c) => c.cajero?.nombre_completo ?? '—') {
  const mapa = new Map()
  for (const c of cortes) {
    const nombre = nombreDe(c)
    const x = mapa.get(nombre) ?? { nombre, cortes: 0, faltantes: 0, sobrantes: 0, neta: 0 }
    const d = c.diferencia_centavos ?? 0
    x.cortes++
    x.neta += d
    if (d < 0) x.faltantes++
    else if (d > 0) x.sobrantes++
    mapa.set(nombre, x)
  }
  return [...mapa.values()].sort((a, b) => a.neta - b.neta || b.faltantes - a.faltantes || a.nombre.localeCompare(b.nombre, 'es'))
}

/* ── Inventario ──────────────────────────────────────────── */
export const NIVEL = {
  CRITICO: { clave: 'CRITICO', label: 'Crítico',    color: 'red',   tono: '#8A4A42' },
  BAJO:    { clave: 'BAJO',    label: 'Bajo',       color: 'amber', tono: '#92400E' },
  NORMAL:  { clave: 'NORMAL',  label: 'Normal',     color: 'green', tono: '#047857' },
  LIBRE:   { clave: 'LIBRE',   label: 'Sin mínimo', color: 'gray',  tono: '#627080' },
  SIN:     { clave: 'SIN',     label: 'Sin existencia', color: 'gray', tono: '#627080' },
}

// Bajar del mínimo dispara el reabastecimiento; a la mitad del mínimo (o agotado) ya es crítico.
// Sin límite configurado no hay alerta: la sucursal puede simplemente no manejar el producto.
export function nivelDe(existencia, minimo) {
  if (minimo == null) return existencia > 0 ? NIVEL.LIBRE : NIVEL.SIN
  if (existencia <= minimo / 2) return NIVEL.CRITICO
  return existencia < minimo ? NIVEL.BAJO : NIVEL.NORMAL
}

export const esBajo = (nivel) => nivel === NIVEL.CRITICO || nivel === NIVEL.BAJO

const PEOR = ['CRITICO', 'BAJO', 'NORMAL', 'LIBRE', 'SIN']
const razon = (s) => s.existencia / s.minimo

/* Une el catálogo con sus existencias (v_existencias) y límites (limites_sucursal).
   Regresa un renglón por producto con el desglose por sucursal. Viendo varias sucursales a la vez:
   - `existencia`, `minimo` y `nivelTotal` son la suma: el almacén puede tapar el faltante de una tienda.
   - `nivel` es el de la sucursal que peor está, y `peor` es esa sucursal. */
export function armarInventario({ productos = [], existencias = [], limites = [] }) {
  const limiteDe = new Map(limites.map(l => [`${l.producto_id}|${l.sucursal_id}`, l]))
  const porProducto = new Map()
  for (const e of existencias) {
    const limite = limiteDe.get(`${e.producto_id}|${e.sucursal_id}`)
    const existencia = Number(e.existencia) || 0
    const minimo = limite ? Number(limite.minimo) : null
    const lista = porProducto.get(e.producto_id) ?? []
    lista.push({
      sucursal_id: e.sucursal_id, existencia, minimo,
      maximo: limite ? Number(limite.maximo) : null,
      nivel: nivelDe(existencia, minimo),
    })
    porProducto.set(e.producto_id, lista)
  }

  return productos.map(p => {
    const porSucursal = porProducto.get(p.id) ?? []
    const conMinimo = porSucursal.filter(s => s.minimo != null)
    const comparables = conMinimo.filter(s => s.minimo > 0)
    const existencia = porSucursal.reduce((s, x) => s + x.existencia, 0)
    const minimo = conMinimo.length ? conMinimo.reduce((s, x) => s + x.minimo, 0) : null
    return {
      ...p,
      categoria: p.categorias?.nombre ?? 'Sin categoría',
      existencia,
      minimo,
      maximo: conMinimo.length ? conMinimo.reduce((s, x) => s + (x.maximo ?? 0), 0) : null,
      bajos: porSucursal.filter(s => esBajo(s.nivel)).length,
      porSucursal,
      nivel: NIVEL[PEOR.find(clave => porSucursal.some(s => s.nivel.clave === clave)) ?? 'SIN'],
      nivelTotal: nivelDe(existencia, minimo),
      peor: comparables.length ? comparables.reduce((a, b) => (razon(b) < razon(a) ? b : a)) : null,
    }
  })
}

/* ── Ventas en ruta (camiones) ───────────────────────────── */
// Una jornada es un día de un chofer en un vehículo cubriendo una ruta (v_ruta_jornadas). Sigue EN_RUTA
// hasta que sube el cierre.
export const enRuta = (jornada) => jornada.estado === 'EN_RUTA'

// Chequeo del vehículo al salir: FALLA_CRITICA en rojo; sin chequeo también se señala.
const CHEQUEO = {
  FALLA_CRITICA: { label: 'Falla crítica', color: 'red', normal: false },
  CON_FALLAS:    { label: 'Con fallas', color: 'amber', normal: false },
  BIEN:          { label: 'Chequeo bien', color: 'green', normal: true },
}
export function estadoChequeo(jornada) {
  return CHEQUEO[jornada.chequeo_resultado] ?? { label: 'Sin chequeo', color: 'amber', normal: false }
}

export function resumenChequeos(jornadas) {
  const r = { criticos: 0, conFallas: 0, sinChequeo: 0 }
  for (const j of jornadas) {
    if (j.chequeo_resultado === 'FALLA_CRITICA') r.criticos++
    else if (j.chequeo_resultado === 'CON_FALLAS') r.conFallas++
    else if (!j.chequeo_resultado) r.sinChequeo++
  }
  return r
}

// Abierta desde hace más de 18 h: nadie la cerró (teléfono perdido, sin pila o sin regresar al almacén).
// Ya no cuenta como "en ruta ahora": hay que ir a cerrarla.
export const HORAS_SIN_CERRAR = 18
export function sinCerrar(jornada, ahora = Date.now()) {
  if (!enRuta(jornada) || !jornada.salida) return false
  return ahora - new Date(jornada.salida).getTime() > HORAS_SIN_CERRAR * 3600000
}

export function resumenJornadas(jornadas, ahora = Date.now()) {
  const r = { jornadas: jornadas.length, enRuta: 0, sinCerrar: 0, vendido: 0, ventas: 0, aCargo: 0, conCargo: 0, merma: 0 }
  for (const j of jornadas) {
    if (sinCerrar(j, ahora)) r.sinCerrar++
    else if (enRuta(j)) r.enRuta++
    r.vendido += j.vendido_centavos ?? 0
    r.ventas += j.ventas ?? 0
    r.merma += j.merma_centavos ?? 0
    if ((j.a_cargo_centavos ?? 0) > 0) {
      r.aCargo += j.a_cargo_centavos
      r.conCargo++
    }
  }
  return r
}

// Por chofer: jornadas, vendido, merma y lo que quedó a su cargo; primero quien más debe.
export function jornadasPorChofer(jornadas, ahora = Date.now()) {
  const porChofer = new Map()
  for (const j of jornadas) {
    const clave = j.chofer_id ?? j.chofer ?? '—'
    const fila = porChofer.get(clave) ?? { chofer_id: j.chofer_id ?? null, nombre: j.chofer ?? '—', jornadas: 0, vendido: 0, merma: 0, aCargo: 0, enRuta: false }
    fila.jornadas++
    fila.vendido += j.vendido_centavos ?? 0
    fila.merma += j.merma_centavos ?? 0
    fila.aCargo += j.a_cargo_centavos ?? 0
    if (enRuta(j) && !sinCerrar(j, ahora)) fila.enRuta = true
    porChofer.set(clave, fila)
  }
  return [...porChofer.values()].sort((a, b) => b.aCargo - a.aCargo || b.vendido - a.vendido)
}

// Con la ruta abierta, más de 15 min sin ubicación quiere decir que la app está cerrada o sin señal.
export const MINUTOS_SIN_UBICACION = 15
export function sinUbicacionReciente(jornada, ahora = Date.now()) {
  if (!enRuta(jornada) || sinCerrar(jornada, ahora)) return false
  if (!jornada.ultima_ubicacion_en) return true
  return ahora - new Date(jornada.ultima_ubicacion_en).getTime() > MINUTOS_SIN_UBICACION * 60000
}

// Para la campana: en ruta y más de 2 h sin mandar ubicación (o sin ninguna desde que salió).
// En la sierra 15 min sin señal es normal; 2 h ya merece una llamada al chofer.
export const HORAS_SIN_SENAL = 2
export function sinSenal(jornada, ahora = Date.now()) {
  if (!enRuta(jornada) || sinCerrar(jornada, ahora)) return false
  const ultimo = jornada.ultima_ubicacion_en ?? jornada.salida
  return Boolean(ultimo) && ahora - new Date(ultimo).getTime() > HORAS_SIN_SENAL * 3600000
}

export function alertasRuta(jornadas, ahora = Date.now()) {
  return {
    sinSenal: jornadas.filter(j => sinSenal(j, ahora)).length,
    sinCerrar: jornadas.filter(j => sinCerrar(j, ahora)).length,
  }
}

// Con qué se entregó el efectivo, si el almacén lo contó billete por billete en el teléfono:
// "3 de $500, 1 de $200, monedas $15.50". Si lo escribió de un jalón no hay desglose.
export function textoDesglose(desglose) {
  if (!Array.isArray(desglose?.billetes)) return null
  return [
    ...desglose.billetes.map(b => `${b.piezas} de ${pesosCorto(b.valor_centavos)}`),
    desglose.monedas_centavos > 0 && `monedas ${pesos(desglose.monedas_centavos)}`,
  ].filter(Boolean).join(', ') || null
}

// Rectángulo [[sur, oeste], [norte, este]] que encierra los puntos [lat, lng], para encuadrar el mapa.
export function limitesDe(puntos) {
  let limites = null
  for (const p of puntos) {
    const [lat, lng] = p ?? []
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) continue
    if (!limites) limites = [[lat, lng], [lat, lng]]
    limites[0][0] = Math.min(limites[0][0], lat)
    limites[0][1] = Math.min(limites[0][1], lng)
    limites[1][0] = Math.max(limites[1][0], lat)
    limites[1][1] = Math.max(limites[1][1], lng)
  }
  return limites
}

/* ── Envíos de los teléfonos que la nube no pudo registrar: qué pasó y qué hacer ──── */
const EXPLICACIONES_ENVIO = [
  [/^No existe el producto/i, 'El teléfono vendió un producto que la nube no conoce: se borró, o se dio de alta en una caja que todavía no lo sube.', 'Revisa que la caja del almacén diga «Al día» y pulsa Reintentar.'],
  [/^La (venta|jornada) .* todavía no llega/i, 'Llegó antes de tiempo: lo que va primero (la venta o la salida del camión) aún no sube del teléfono.', 'Se arregla solo: pulsa Reintentar en unos minutos.'],
  [/^(No existe el vehículo|El vehículo no existe o está inactivo)/i, 'El camión con el que salió ya no está dado de alta o está desactivado.', 'Actívalo en Rutas › Vehículos y pulsa Reintentar.'],
  [/^(No existe la persona|La persona no existe o está desactivada)/i, 'El chofer o encargado de ese envío está dado de baja o ya no existe.', 'Revísalo en Distribuidores y pulsa Reintentar.'],
  [/^La presentación .* no es del producto/i, 'El teléfono tiene un catálogo viejo.', 'Pide al chofer que cierre y vuelva a abrir la app para actualizarlo, y pulsa Reintentar.'],
  [/^La jornada .* es de otra ruta/i, 'El teléfono mandó datos de un camión de otra ruta.', 'Revisa en qué ruta está registrado ese teléfono.'],
  [/^(Este teléfono|La ruta no está dada de alta)/i, 'El teléfono o la ruta está dado de baja o no registrado.', 'Revísalo en Rutas y pulsa Reintentar.'],
  [/^(Falta|Cantidad inválida|La venta .* no trae productos|La merma necesita|El chequeo no trae)/i, 'El envío llegó incompleto desde el teléfono.', 'Avisa a quien mantiene la app de los choferes y pásale el detalle.'],
]

/** Traduce el error de un envío a { que, hacer }; si no se conoce, devuelve el texto tal cual. */
export function explicarEnvio(error) {
  const texto = String(error ?? '').trim()
  for (const [patron, que, hacer] of EXPLICACIONES_ENVIO) {
    if (patron.test(texto)) return { que, hacer, conocido: true }
  }
  return { que: texto || 'No se pudo registrar.', hacer: 'Pulsa Reintentar; si vuelve a fallar, avisa a quien mantiene la app.', conocido: false }
}

/* ── Computadoras de caja: cada una avisa a la nube cada minuto ──── */
export const MINUTOS_DESCONECTADA = 3

export function estadoCaja(c) {
  if (!c.activo) return { texto: 'Dada de baja', color: 'gray', orden: 4 }
  if (!c.ultimo_contacto) return { texto: 'Sin avisos todavía', color: 'gray', orden: 3 }
  const ahora = c.ahora ? new Date(c.ahora).getTime() : Date.now()
  const minutos = (ahora - new Date(c.ultimo_contacto).getTime()) / 60000
  if (minutos > MINUTOS_DESCONECTADA) return { texto: 'Desconectada', color: 'red', orden: 0 }
  if (c.rechazados > 0) return { texto: 'Con errores al subir', color: 'amber', orden: 1 }
  if (c.pendientes > 0) return { texto: 'Subiendo pendientes', color: 'amber', orden: 2 }
  return { texto: 'En línea', color: 'green', orden: 5 }
}

/**
 * Lo que necesita atención hoy, junto en un solo lugar del panel. Cada fuente puede venir en null
 * (no se pudo consultar o la base aún no la tiene) y entonces simplemente no aparece.
 */
export function paraRevisar({ bloqueos, cortes, cajas, envios } = {}) {
  const lista = []
  const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`
  if (bloqueos?.length) {
    lista.push({ clave: 'bloqueos', path: '/usuarios',
      texto: `${n(bloqueos.length, 'persona quiere', 'personas quieren')} entrar fuera de su horario`,
      accion: 'Dejarlo entrar' })
  }
  const descuadrados = (cortes ?? []).filter(c => (c.diferencia_centavos ?? 0) !== 0)
  if (descuadrados.length) {
    const faltante = descuadrados.reduce((s, c) => s + Math.min(0, c.diferencia_centavos), 0)
    lista.push({ clave: 'cortes', path: '/cajas',
      texto: `${n(descuadrados.length, 'corte no cuadró', 'cortes no cuadraron')} hoy`
        + (faltante < 0 ? ` (faltan ${(-faltante / 100).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })})` : ''),
      accion: 'Ver cortes' })
  }
  const conProblema = (cajas ?? []).filter(c => estadoCaja(c).orden <= 1)
  if (conProblema.length) {
    lista.push({ clave: 'cajas', path: '/cajas',
      texto: `${n(conProblema.length, 'computadora de caja', 'computadoras de caja')} sin conexión o con errores`,
      accion: 'Ver cajas' })
  }
  if (envios?.length) {
    lista.push({ clave: 'envios', path: '/rutas',
      texto: `${n(envios.length, 'envío de un camión no se pudo', 'envíos de los camiones no se pudieron')} registrar`,
      accion: 'Revisar' })
  }
  return lista
}
