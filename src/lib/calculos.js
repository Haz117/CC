/* PostgREST no suma ni agrupa: los totales se calculan aquí, con las filas que llegan.
   Todo el dinero sigue en centavos; se convierte a pesos solo al mostrar. */
// Con extensión para que `node --test` pueda importar este módulo sin pasar por Vite.
import { diaLocal, diaCorto, inicioDelDia, sumarDias, pesos, pesosCorto, ordenNatural } from '../utils/fmt.js'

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
const COLOR_METODO    = { EFECTIVO: '#146C34', TARJETA: '#B45309', TRANSFERENCIA: '#1D5A9E' }
export const etiquetaMetodo = (metodo) => ETIQUETA_METODO[metodo] ?? capital(metodo)
export const colorMetodo    = (metodo) => COLOR_METODO[metodo] ?? '#59636F'

// Un ticket puede pagarse con varios métodos.
export function metodoDeVenta(venta) {
  const metodos = [...new Set((venta.venta_pagos ?? []).map(p => p.metodo))]
  if (metodos.length === 0) return '—'
  return metodos.length > 1 ? 'Mixto' : etiquetaMetodo(metodos[0])
}

/* Lo devuelto a los clientes se resta el día en que se devolvió, no el de la venta: así lo hacen el
   corte y los Indicadores de la caja, y así las dos cifras coinciden. */
export const totalDevuelto = (devoluciones = []) => devoluciones.reduce((s, d) => s + (d.reembolso_centavos ?? 0), 0)

// Lo devuelto de cada venta: Map venta_id → centavos.
export function devueltoPorVenta(devoluciones = []) {
  const mapa = new Map()
  for (const d of devoluciones) mapa.set(d.venta_id, (mapa.get(d.venta_id) ?? 0) + (d.reembolso_centavos ?? 0))
  return mapa
}

// `vendido` ya trae restadas las devoluciones; `bruto` es la suma de los tickets.
export function resumenVentas(ventas, devoluciones = []) {
  let completadas = 0, canceladas = 0, bruto = 0, cancelado = 0
  for (const v of ventas) {
    if (esCompletada(v)) { completadas++; bruto += v.total_centavos }
    else if (esCancelada(v)) { canceladas++; cancelado += v.total_centavos }
  }
  const devuelto = totalDevuelto(devoluciones)
  const vendido = bruto - devuelto
  return {
    completadas, canceladas, vendido, bruto, devuelto, cancelado,
    otras: ventas.length - completadas - canceladas,
    ticketPromedio: completadas ? Math.round(vendido / completadas) : 0,
  }
}

// Ventas completadas menos devoluciones por día local, con los días sin venta en cero.
// La hoja de una tabla que sí existe: si la lista se achica sola (otra persona surtió, llegó una venta), no se queda en una vacía.
export const hojaValida = (hoja, cuantos, porHoja) => Math.min(hoja, Math.max(1, Math.ceil(cuantos / porHoja)))

/**
 * Cuando no cupieron todas las ventas solo llegaron las más recientes: `primerDia` es el primer día completo y las
 * devoluciones de antes se quitan, porque restarían de ventas que no están. Si cupieron todas, no cambia nada.
 */
export function soloLoCargado({ filas = [], truncado = false } = {}, devoluciones = [], primerDia) {
  if (!truncado || !filas.length) return { primerDia, devoluciones }
  const primera = filas.reduce((min, v) => Math.min(min, new Date(v.fecha).getTime()), Infinity)
  return {
    primerDia: diaLocal(sumarDias(inicioDelDia(new Date(primera)), 1)),
    devoluciones: devoluciones.filter(d => new Date(d.fecha).getTime() >= primera),
  }
}

/** Lo que se escribe dentro del Excel cuando no trae todo; vacío si está completo. */
export const notaIncompleto = (consulta) => consulta?.truncado
  ? ` · INCOMPLETO: son ${consulta.total.toLocaleString('es-MX')} y aquí van las ${consulta.filas.length.toLocaleString('es-MX')} más recientes. Elige menos días o una sucursal`
  : ''

export function ventasPorDia(ventas, primerDia, ultimoDia, devoluciones = []) {
  const dias = new Map()
  const fin = inicioDelDia(ultimoDia)
  for (let d = inicioDelDia(primerDia); d <= fin; d = sumarDias(d, 1)) {
    dias.set(diaLocal(d), { dia: diaLocal(d), etiqueta: diaCorto(d), centavos: 0, tickets: 0 })
  }
  for (const v of ventas) {
    const dia = esCompletada(v) && dias.get(diaLocal(v.fecha))
    if (dia) { dia.centavos += v.total_centavos; dia.tickets++ }
  }
  for (const d of devoluciones) {
    const dia = dias.get(diaLocal(d.fecha))
    if (dia) dia.centavos -= d.reembolso_centavos ?? 0
  }
  return [...dias.values()].map(d => ({ ...d, total: d.centavos / 100 }))
}

// Ventas completadas menos devoluciones de un día por hora local, de la primera a la última con movimiento.
export function ventasPorHora(ventas, devoluciones = []) {
  const horas = new Map()
  for (const v of ventas) {
    if (!esCompletada(v)) continue
    const h = new Date(v.fecha).getHours()
    const hora = horas.get(h) ?? { hora: h, centavos: 0, tickets: 0 }
    hora.centavos += v.total_centavos
    hora.tickets++
    horas.set(h, hora)
  }
  for (const d of devoluciones) {
    const h = new Date(d.fecha).getHours()
    const hora = horas.get(h) ?? { hora: h, centavos: 0, tickets: 0 }
    hora.centavos -= d.reembolso_centavos ?? 0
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

// Por sucursal, ya sin devoluciones: Map sucursal_id → { centavos, tickets, canceladas, devuelto }
export function ventasPorSucursal(ventas, devoluciones = []) {
  const mapa = new Map()
  const vacia = (id) => ({ sucursal_id: id, centavos: 0, tickets: 0, canceladas: 0, devuelto: 0 })
  for (const v of ventas) {
    const s = mapa.get(v.sucursal_id) ?? vacia(v.sucursal_id)
    if (esCompletada(v)) { s.centavos += v.total_centavos; s.tickets++ }
    else if (esCancelada(v)) s.canceladas++
    mapa.set(v.sucursal_id, s)
  }
  for (const d of devoluciones) {
    const s = mapa.get(d.sucursal_id) ?? vacia(d.sucursal_id)
    s.centavos -= d.reembolso_centavos ?? 0
    s.devuelto += d.reembolso_centavos ?? 0
    mapa.set(d.sucursal_id, s)
  }
  return mapa
}

// Lo que la nube ya sumó por sucursal y día, junto por sucursal (desde `primerDia`, si se dice).
export function sumarPorSucursal(porDia, primerDia = '') {
  const mapa = new Map()
  for (const d of porDia) {
    if (d.dia < primerDia) continue
    const s = mapa.get(d.sucursal_id) ?? { sucursal_id: d.sucursal_id, centavos: 0, tickets: 0 }
    s.centavos += d.centavos
    s.tickets += d.tickets
    mapa.set(d.sucursal_id, s)
  }
  return mapa
}

// Lo mismo, junto por día, con los días sin venta en cero (como `ventasPorDia`).
export function sumarPorDia(porDia, primerDia, ultimoDia) {
  const dias = ventasPorDia([], primerDia, ultimoDia)
  const de = new Map(dias.map(d => [d.dia, d]))
  for (const d of porDia) {
    const dia = de.get(d.dia)
    if (dia) { dia.centavos += d.centavos; dia.tickets += d.tickets; dia.total = dia.centavos / 100 }
  }
  return dias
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

/* ── Gastos y nómina ─────────────────────────────────────── */
// Los mismos nombres que usa la caja
export const CATEGORIA_GASTO = {
  RENTA: 'Renta', ELECTRICIDAD: 'Electricidad', INTERNET: 'Internet', SEGURO_LOCAL: 'Seguro del local', IMSS_INFONAVIT: 'IMSS/Infonavit',
  IMPUESTO_NOMINA: 'Impuesto sobre nómina', TRANSPORTE: 'Transporte', PUBLICIDAD: 'Publicidad', INDIRECTOS: 'Gastos indirectos',
}

// Cuánto se fue en el mes y en qué. Los sueldos llevan su comida, igual que en la caja.
export function resumenGastos(gastos = [], nomina = []) {
  const porSucursal = new Map()
  const porCategoria = new Map()
  const sumar = (mapa, id, centavos) => mapa.set(id, (mapa.get(id) ?? 0) + centavos)
  let totalGastos = 0, fijos = 0, sueldos = 0
  for (const g of gastos) {
    totalGastos += g.monto_centavos
    if (g.tipo === 'FIJO') fijos += g.monto_centavos
    sumar(porSucursal, g.sucursal_id, g.monto_centavos)
    sumar(porCategoria, g.categoria, g.monto_centavos)
  }
  for (const n of nomina) {
    const pago = n.salario_centavos + n.comida_centavos
    sueldos += pago
    sumar(porSucursal, n.sucursal_id, pago)
    if (pago) sumar(porCategoria, 'SUELDOS', pago)
  }
  const ordenar = (mapa) => [...mapa].map(([id, centavos]) => ({ id, centavos })).sort((a, b) => b.centavos - a.centavos)
  return {
    total: totalGastos + sueldos, gastos: totalGastos, fijos, sueldos,
    personas: new Set(nomina.map(n => n.usuario_id)).size,
    sucursales: ordenar(porSucursal),
    categorias: ordenar(porCategoria).map(c => ({ ...c, nombre: c.id === 'SUELDOS' ? 'Sueldos y comida' : CATEGORIA_GASTO[c.id] ?? c.id })),
  }
}

const semanaDe = (usuario, sucursal, lunes) => `${usuario}|${sucursal}|${lunes}`

// Un renglón por persona y sucursal, con sus semanas del mes sumadas y cuántas ya se le pagaron.
// pagos = null: la nube todavía no los tiene, y no se dice nada de pagado.
export function nominaPorPersona(nomina = [], pagos = null) {
  const mapa = new Map()
  const pagadas = new Set((pagos ?? []).map(p => semanaDe(p.usuario_id, p.sucursal_id, p.periodo_inicio)))
  for (const n of nomina) {
    const id = `${n.usuario_id}|${n.sucursal_id}`
    const p = mapa.get(id) ?? { id, nombre: n.usuarios?.nombre_completo ?? 'Sin nombre', sucursal_id: n.sucursal_id, semanas: 0, salario: 0, comida: 0, porPagar: pagos ? 0 : null, semanasPorPagar: 0 }
    p.semanas++
    // Una semana en cero no se debe, igual que en la caja
    if (pagos && n.salario_centavos + n.comida_centavos > 0 && !pagadas.has(semanaDe(n.usuario_id, n.sucursal_id, n.semana_inicio))) {
      p.porPagar += n.salario_centavos + n.comida_centavos
      p.semanasPorPagar++
    }
    p.salario += n.salario_centavos
    p.comida += n.comida_centavos
    mapa.set(id, p)
  }
  return [...mapa.values()].sort((a, b) => ordenNatural(a.nombre, b.nombre))
}

// Lo que es de la tienda es el resto: así las dos partes siempre suman la ganancia, igual que en la caja.
export function resumenQuienGana(datos = [], sucursalId) {
  const todas = datos.filter(d => !sucursalId || d.sucursal_id === sucursalId).map(d => ({
    id: d.sucursal_id, sucursal: d.sucursal, venta: d.venta_centavos, ganancia: d.ganancia_centavos,
    almacen: d.almacen_centavos, tienda: d.ganancia_centavos - d.almacen_centavos, recibido: d.recibido_centavos,
  }))
  // Las que no vendieron ni recibieron nada solo alargan la hoja: se dice cuántas son
  const filas = todas.filter(f => f.venta || f.ganancia || f.almacen || f.recibido)
  const suma = (campo) => filas.reduce((s, f) => s + f[campo], 0)
  return { filas, sinVentas: todas.length - filas.length, venta: suma('venta'), ganancia: suma('ganancia'), almacen: suma('almacen'), tienda: suma('tienda'), recibido: suma('recibido') }
}

/* ── Compras a proveedores ───────────────────────────────── */
export function resumenCompras(compras) {
  const mapa = new Map()
  let total = 0
  for (const c of compras) {
    total += c.total_centavos
    const nombre = c.proveedores?.nombre ?? 'Sin proveedor'
    const p = mapa.get(c.proveedor_id) ?? { id: c.proveedor_id, nombre, centavos: 0, compras: 0 }
    p.centavos += c.total_centavos
    p.compras++
    mapa.set(c.proveedor_id, p)
  }
  return { total, compras: compras.length, proveedores: [...mapa.values()].sort((a, b) => b.centavos - a.centavos) }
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
// Los renglones del Excel de Ventas: la suma de «total» menos la de «devuelto» da lo vendido de la pantalla.
// Una cancelada no suma (va en su columna) y una devolución de una venta de otro día lleva su propio renglón.
export function renglonesDeExcel(ventas, devoluciones, etiquetaDe, sucursalDe) {
  const enLista = new Set(ventas.map(v => v.id))
  const dinero = (centavos) => (centavos / 100).toFixed(2)
  return [
    ...ventas.map(v => ({
      folio: v.folio, fecha: new Date(v.fecha), sucursal: v.sucursal, cajero: v.cajeroNombre, pago: v.metodo,
      total: dinero(esCompletada(v) ? v.total_centavos : 0), devuelto: dinero(v.devuelto),
      cancelado: dinero(esCompletada(v) ? 0 : v.total_centavos), estado: etiquetaDe(v.estado),
    })),
    ...devoluciones.filter(d => !enLista.has(d.venta_id)).map(d => ({
      folio: d.folio, fecha: new Date(d.fecha), sucursal: sucursalDe(d.sucursal_id), cajero: '', pago: '',
      total: '0.00', devuelto: dinero(d.reembolso_centavos), cancelado: '0.00', estado: 'Devolución de otro día',
    })),
  ]
}

export function diferenciasPorCajero(cortes, nombreDe = (c) => c.cajero?.nombre_completo ?? '—', quienEs = nombreDe) {
  const mapa = new Map()
  for (const c of cortes) {
    const nombre = nombreDe(c)
    const quien = quienEs(c) // dos personas pueden llamarse igual
    const x = mapa.get(quien) ?? { nombre, cortes: 0, faltantes: 0, sobrantes: 0, neta: 0 }
    const d = c.diferencia_centavos ?? 0
    x.cortes++
    x.neta += d
    if (d < 0) x.faltantes++
    else if (d > 0) x.sobrantes++
    mapa.set(quien, x)
  }
  return [...mapa.values()].sort((a, b) => a.neta - b.neta || b.faltantes - a.faltantes || ordenNatural(a.nombre, b.nombre))
}

/* ── Inventario ──────────────────────────────────────────── */
export const NIVEL = {
  CRITICO: { clave: 'CRITICO', label: 'Crítico',    color: 'red',   tono: '#B42318' },
  BAJO:    { clave: 'BAJO',    label: 'Bajo',       color: 'amber', tono: '#8A5100' },
  NORMAL:  { clave: 'NORMAL',  label: 'Normal',     color: 'green', tono: '#146C34' },
  LIBRE:   { clave: 'LIBRE',   label: 'Sin mínimo', color: 'gray',  tono: '#59636F' },
  SIN:     { clave: 'SIN',     label: 'Sin existencia', color: 'gray', tono: '#59636F' },
}

// Llegar al mínimo dispara el reabastecimiento, igual que en la caja; a la mitad del mínimo (o agotado) ya es crítico.
// Sin límite configurado no hay alerta: la sucursal puede simplemente no manejar el producto.
export function nivelDe(existencia, minimo) {
  if (minimo == null) return existencia > 0 ? NIVEL.LIBRE : NIVEL.SIN
  if (existencia <= minimo / 2) return NIVEL.CRITICO
  return existencia <= minimo ? NIVEL.BAJO : NIVEL.NORMAL
}

export const esBajo = (nivel) => nivel === NIVEL.CRITICO || nivel === NIVEL.BAJO

const PEOR = ['CRITICO', 'BAJO', 'NORMAL', 'LIBRE', 'SIN']
const razon = (s) => s.existencia / s.minimo

/* Los pedidos que todavía hacen falta, con lo que falta hoy. Misma regla que la caja (OrdenRepository.java), que los
   esconde sin cerrarlos: la tienda ya tiene su máximo, o volvió a pasar de su mínimo. El que se hizo con la tienda
   arriba de su mínimo es el resto de un surtido que se dejó pedido: ese espera hasta que se llene. Si ya se llenó una
   vez, se cumplió: por vender una pieza no vuelve a salir, hasta que baje a su mínimo (para eso son los `movimientos`
   de después del pedido, sin los de lo caducado).
   `existencias` ya trae lo que va en camino; `caducado` es lo que de ahí ya no se puede vender. */
export function pedidosQueFaltan({ ordenes = [], limites = [], existencias = [], caducado = [], movimientos = [] }) {
  const clave = (x) => `${x.producto_id}|${x.sucursal_id}`
  const limiteDe = new Map(limites.map(l => [clave(l), l]))
  const tiene = new Map()
  for (const e of existencias) tiene.set(clave(e), (tiene.get(clave(e)) ?? 0) + (Number(e.existencia) || 0))
  for (const e of caducado) tiene.set(clave(e), (tiene.get(clave(e)) ?? 0) - (Number(e.existencia) || 0))
  const redondo = (n) => Math.round(n * 1000) / 1000
  // De lo que hay hoy hacia atrás, hasta el momento del pedido
  const yaSeLleno = (o, hay, maximo) => {
    let habia = hay
    return movimientos
      .filter(m => clave(m) === clave(o) && Date.parse(m.fecha) > Date.parse(o.creado_en))
      .sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha))
      .some(m => redondo(habia -= Number(m.cantidad) || 0) >= maximo)
  }
  // Dos cajas de una tienda pueden pedir lo mismo antes de verse: es un solo pedido, el primero, como en la caja.
  const primero = new Map()
  for (const o of ordenes) {
    const otro = primero.get(clave(o))
    const antes = otro && (Date.parse(o.creado_en) - Date.parse(otro.creado_en) || (o.id < otro.id ? -1 : 1))
    if (!otro || antes < 0) primero.set(clave(o), o)
  }
  return [...primero.values()].flatMap(o => {
    const limite = limiteDe.get(clave(o))
    if (!limite) return [o]
    const hay = redondo(tiene.get(clave(o)) ?? 0)
    const falta = redondo(Number(limite.maximo) - Math.max(hay, 0))
    const porMinimo = Number(o.existencia) <= Number(o.minimo)
    if (falta <= 0) return []
    if (hay > Number(limite.minimo) && (porMinimo || yaSeLleno(o, hay, Number(limite.maximo)))) return []
    return [{ ...o, existencia: hay, maximo: Number(limite.maximo), cantidad_sugerida: falta }]
  })
}

/* Une el catálogo con sus existencias (v_existencias) y límites (limites_sucursal).
   Regresa un renglón por producto con el desglose por sucursal. Viendo varias sucursales a la vez:
   - `existencia`, `minimo` y `nivelTotal` son la suma: el almacén puede tapar el faltante de una tienda.
   - `nivel` es el de la sucursal que peor está, y `peor` es esa sucursal. */
// Lo caducado no cuenta como que hay (igual que en la caja): no se puede vender. Va aparte, en `caducado`.
export function armarInventario({ productos = [], existencias = [], limites = [], caducado = [] }) {
  const caducadoDe = new Map(caducado.map(c => [`${c.producto_id}|${c.sucursal_id}`, Number(c.existencia) || 0]))
  const limiteDe = new Map(limites.map(l => [`${l.producto_id}|${l.sucursal_id}`, l]))
  const porProducto = new Map()
  for (const e of existencias) {
    const limite = limiteDe.get(`${e.producto_id}|${e.sucursal_id}`)
    const malo = Math.max(0, caducadoDe.get(`${e.producto_id}|${e.sucursal_id}`) ?? 0)
    const existencia = Math.round(((Number(e.existencia) || 0) - malo) * 1000) / 1000
    // Con máximo en cero la sucursal no maneja el producto: para la caja tampoco tiene mínimo
    const conLimite = limite && Number(limite.maximo) > 0
    const minimo = conLimite ? Number(limite.minimo) : null
    const lista = porProducto.get(e.producto_id) ?? []
    lista.push({
      sucursal_id: e.sucursal_id, existencia, caducado: malo, minimo,
      maximo: conLimite ? Number(limite.maximo) : null,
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
      caducado: Math.round(porSucursal.reduce((s, x) => s + x.caducado, 0) * 1000) / 1000,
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

// En qué tiendas falta: el total puede verse sobrado y el producto estar en crítico en una sola.
export const faltaEn = (p, nombre) => p.porSucursal.filter(s => esBajo(s.nivel)).map(s => nombre(s.sucursal_id)).join(', ')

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

// Pedidos a sucursales. Sin la revisión de la carga en la nube (no viene `carga`) se ven como antes.
export const esperaPermiso = (p) => !p.recibido_en && Boolean(p.ruta) && p.carga?.estado === 'POR_AUTORIZAR'
export function estadoPedido(p) {
  // Lo que el camión lleva para vender: lo recibe el chofer al contarlo
  if (p.para_vender && p.recibido_en) return p.con_diferencia ? { texto: 'Contada con diferencias', color: 'red' } : { texto: 'Ya la contó', color: 'green' }
  if (p.para_vender && !p.carga) return { texto: 'Falta que la cuente', color: 'amber' }
  if (p.recibido_en) return p.con_diferencia ? { texto: 'Recibido con diferencias', color: 'red' } : { texto: 'Recibido', color: 'green' }
  if (!p.ruta) return { texto: 'Espera en el almacén', color: 'amber' }
  if (p.fallo) return { texto: 'No se entregó', color: 'red' }
  if (esperaPermiso(p)) return { texto: 'Espera tu permiso', color: 'red' }
  if (p.carga?.estado === 'RECHAZADA') return { texto: 'La está contando otra vez', color: 'amber' }
  if ('carga' in p && !p.carga) return { texto: 'Sin revisar la carga', color: 'amber' }
  return { texto: `En camino · ${p.ruta}`, color: 'orange' }
}

// En el mapa, un punto por ruta: el último lugar de cada camión (y el de la jornada que se está viendo).
// Con un mes de muchas rutas serían cientos de puntos encimados. Las jornadas llegan de la más nueva a la más vieja.
export function ultimaPorRuta(jornadas, elegida = null) {
  const vistas = new Set()
  return jornadas.filter(j => {
    if (!Number.isFinite(j.lat)) return false
    const primera = !vistas.has(j.sucursal_id)
    vistas.add(j.sucursal_id)
    return primera || j.jornada_id === elegida?.jornada_id
  })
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
  [/^(No existe la persona|La persona no existe o está desactivada)/i, 'El chofer de ese envío está dado de baja o ya no existe.', 'Revísalo en Choferes y pulsa Reintentar.'],
  [/^La presentación .* no es del producto/i, 'El teléfono tiene un catálogo viejo.', 'Pide al chofer que cierre y vuelva a abrir la app para actualizarlo, y pulsa Reintentar.'],
  [/^La jornada .* es de otra ruta/i, 'El teléfono mandó datos de un camión de otra ruta.', 'Revisa en qué ruta está registrado ese teléfono.'],
  [/^(Este teléfono|La ruta no está dada de alta)/i, 'El teléfono o la ruta está dado de baja o no registrado.', 'Revísalo en Rutas y pulsa Reintentar.'],
  [/^(Falta|Cantidad inválida|La venta .* no trae productos|La merma necesita|El chequeo no trae)/i, 'El envío llegó incompleto desde el teléfono.', 'Avisa a quien mantiene la app de los choferes y pásale el detalle.'],
]

/**
 * Reintenta uno por uno los envíos con error, del más viejo al más nuevo: una venta necesita que antes haya
 * entrado el inicio de su jornada. Si se va el internet se detiene; lo demás sigue guardado.
 */
export async function reintentarEnvios(envios, reprocesar, alAvanzar = () => {}) {
  const enOrden = [...envios].sort((a, b) => Date.parse(a.creado_en) - Date.parse(b.creado_en))
  let pasaron = 0
  let siguen = 0
  for (const [i, e] of enOrden.entries()) {
    alAvanzar(i + 1, enOrden.length)
    try {
      const r = await reprocesar(e.id)
      if (r?.estado === 'PROCESADO') pasaron++
      else siguen++
    } catch (error) {
      return { pasaron, siguen, sinIntentar: enOrden.length - i, error }
    }
  }
  return { pasaron, siguen, sinIntentar: 0, error: null }
}

/** Traduce el error de un envío a { que, hacer }; si no se conoce, devuelve el texto tal cual. */
export function explicarEnvio(error) {
  const texto = String(error ?? '').trim()
  for (const [patron, que, hacer] of EXPLICACIONES_ENVIO) {
    if (patron.test(texto)) return { que, hacer, conocido: true }
  }
  return { que: texto || 'No se pudo registrar.', hacer: 'Pulsa Reintentar; si vuelve a fallar, avisa a quien mantiene la app.', conocido: false }
}

/* ── Computadoras de caja: cada una avisa a la nube cada minuto ──── */
// Los mismos tiempos que la caja (EstadoCajas.java): a los 3 minutos puede ser un corte de internet; a la hora hay que ir a ver
export const MINUTOS_EN_LINEA = 3
export const MINUTOS_DESCONECTADA = 60

export function estadoCaja(c) {
  if (!c.activo) return { texto: 'Dada de baja', color: 'gray', orden: 4 }
  if (!c.ultimo_contacto) return { texto: 'Sin avisos todavía', color: 'gray', orden: 3 }
  const ahora = c.ahora ? new Date(c.ahora).getTime() : Date.now()
  const minutos = (ahora - new Date(c.ultimo_contacto).getTime()) / 60000
  if (minutos > MINUTOS_DESCONECTADA) return { texto: 'Desconectada', color: 'red', orden: 0 }
  if (minutos > MINUTOS_EN_LINEA && !(c.rechazados > 0)) return { texto: 'Sin aviso reciente', color: 'gray', orden: 2 }
  if (c.rechazados > 0) return { texto: 'Con errores al subir', color: 'amber', orden: 1 }
  if (c.pendientes > 0) return { texto: 'Subiendo pendientes', color: 'amber', orden: 2 }
  return { texto: 'En línea', color: 'green', orden: 5 }
}

/** Los avisos de respaldo valen estos días: una caja que ya no se usa deja de anotarlos. */
export const DIAS_AVISO_RESPALDO = 7

/**
 * Las computadoras que no han podido guardar su respaldo, igual que en el Inicio de la caja: cada una lo anota en la
 * bitácora y solo cuenta su última nota (si ya volvió a respaldar, no sale).
 */
export function cajasSinRespaldo(notas) {
  const ultima = new Map()
  for (const n of notas ?? []) {
    const otra = ultima.get(n.entidad_id)
    if (!otra || new Date(n.fecha) > new Date(otra.fecha)) ultima.set(n.entidad_id, n)
  }
  return [...ultima.values()]
    .filter(n => n.accion === 'RESPALDO_FALLIDO')
    .map(n => ({ dispositivo_id: n.entidad_id, detalle: n.descripcion }))
}

/** De los que quisieron entrar fuera de su horario, los que faltan por decidir. */
export function sinRechazados(pendientes, rechazados) {
  const ya = new Set((rechazados ?? []).map(r => r.id))
  return (pendientes ?? []).filter(b => !ya.has(b.id))
}

/** Cuántas computadoras de caja están sin conexión o con errores al subir. */
export const cajasConProblema = (cajas) => (cajas ?? []).filter(c => estadoCaja(c).orden <= 1).length

/** A dónde lleva un aviso: a la pantalla y, si tiene `ver`, justo a lo que hay que atender. */
export const destinoDe = (aviso) => (aviso.ver ? `${aviso.path}?ver=${aviso.ver}` : aviso.path)

/**
 * La única lista de avisos: la usan la campana y «Para revisar hoy» del Inicio. Recibe los conteos de contarAvisos;
 * uno que falte (la base aún no lo tiene) simplemente no aparece. `viejo`: los conteos son de otro día («el 28 dic»).
 * `dato`: no hay nada que hacer, solo se informa; no cuenta en el globo de la campana ni sale en el Inicio.
 */
export function avisosDe(c = {}, viejo = null) {
  const n = (x, uno, varios) => `${x} ${x === 1 ? uno : varios}`
  const cuando = viejo ?? 'hoy'
  const falta = c.faltanteCortes < 0 ? ` (faltan ${(-c.faltanteCortes / 100).toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })})` : ''
  return [
    c.porContestar > 0 && { id: 'cargas', tipo: 'error', path: '/rutas', ver: 'pedidos', accion: 'Decidir',
      texto: `${n(c.porContestar, 'pedido espera', 'pedidos esperan')} tu permiso para salir: no va${c.porContestar === 1 ? '' : 'n'} completo${c.porContestar === 1 ? '' : 's'}` },
    c.fueraDeHorario > 0 && { id: 'accesos', tipo: 'error', path: '/usuarios', accion: 'Decidir',
      texto: `${n(c.fueraDeHorario, 'persona quiere', 'personas quieren')} entrar fuera de su horario: decide si entra${c.fueraDeHorario === 1 ? '' : 'n'}` },
    c.chequeosCriticos > 0 && { id: 'chequeos', tipo: 'error', path: '/rutas', ver: 'jornadas', accion: 'Ver camión',
      texto: `${n(c.chequeosCriticos, 'camión salió', 'camiones salieron')} ${cuando} con una falla crítica en el chequeo` },
    c.sinSenal > 0 && { id: 'sin-senal', tipo: 'error', path: '/rutas', ver: 'mapa', accion: 'Ver camión',
      texto: `${n(c.sinSenal, 'camión lleva', 'camiones llevan')} más de 2 horas sin mandar su ubicación: llama al chofer` },
    c.sinCerrar > 0 && { id: 'sin-cerrar', tipo: 'aviso', path: '/rutas', ver: 'jornadas', accion: 'Ver cuál',
      texto: `${n(c.sinCerrar, 'jornada sigue abierta', 'jornadas siguen abiertas')} desde ayer: alguien tiene que cerrarla` },
    c.enviosConError > 0 && { id: 'envios', tipo: 'error', path: '/rutas', ver: 'envios', accion: 'Revisar',
      texto: `${n(c.enviosConError, 'envío de los teléfonos no se pudo', 'envíos de los teléfonos no se pudieron')} registrar: revísalos en Rutas` },
    c.ordenesPendientes > 0 && { id: 'ordenes', tipo: 'error', path: '/inventario', ver: 'por-surtir', accion: 'Ver pedidos',
      texto: `${n(c.ordenesPendientes, 'pedido de sucursal', 'pedidos de sucursales')} por surtir: hay productos bajo el mínimo` },
    c.cortesConDiferencia > 0 && { id: 'cortes', tipo: 'error', path: '/cajas', ver: 'diferencias', accion: 'Ver cortes',
      texto: `${n(c.cortesConDiferencia, 'corte de caja cerró', 'cortes de caja cerraron')} ${cuando} con diferencia${falta}` },
    c.cortesTarde > 0 && { id: 'cortes-tarde', tipo: 'error', path: '/cajas', ver: 'tarde', accion: 'Ver cortes',
      texto: `${n(c.cortesTarde, 'corte de un día anterior llegó', 'cortes de días anteriores llegaron')} hoy con diferencia` },
    // Tipo «aviso»: en la noche se apagan todas, y no es para sonar en el teléfono
    c.cajasConProblema > 0 && { id: 'computadoras', tipo: 'aviso', path: '/cajas', ver: 'computadoras', accion: 'Ver cajas',
      texto: `${n(c.cajasConProblema, 'computadora de caja', 'computadoras de caja')} sin conexión o con errores` },
    c.sinRespaldo > 0 && { id: 'respaldos', tipo: 'aviso', path: '/cajas', ver: 'computadoras', accion: 'Ver qué hacer',
      texto: `${n(c.sinRespaldo, 'caja lleva', 'cajas llevan')} días sin guardar su respaldo` },
    c.canceladasHoy > 0 && { id: 'canceladas', tipo: 'aviso', dato: true, path: '/ventas',
      texto: `${n(c.canceladasHoy, 'venta cancelada', 'ventas canceladas')} ${cuando}` },
    c.cajasAbiertas > 0 && { id: 'cajas', tipo: 'info', dato: true, path: '/cajas',
      texto: `${n(c.cajasAbiertas, 'caja abierta', 'cajas abiertas')} ${viejo ?? 'en este momento'}` },
  ].filter(Boolean)
}

/* ── Gasolina de los camiones ────────────────────────────── */
// Cada carga con sus km por litro: los kilómetros desde la carga anterior de ese camión entre los litros que se le
// pusieron, igual que la caja. La más reciente primero; la primera de cada camión no tiene con qué medirse.
export function cargasConRendimiento(cargas = []) {
  const anterior = new Map()
  return [...cargas]
    .sort((a, b) => a.fecha.localeCompare(b.fecha) || a.kilometraje - b.kilometraje)
    .map(c => {
      const km = anterior.has(c.vehiculo_id) ? c.kilometraje - anterior.get(c.vehiculo_id) : 0
      anterior.set(c.vehiculo_id, c.kilometraje)
      return { ...c, km: km > 0 ? km : null, rinde: km > 0 ? km / Number(c.litros) : null }
    })
    .reverse()
}

export function resumenGasolina(cargas = []) {
  const camiones = new Map()
  let total = 0, litros = 0
  for (const c of cargas) {
    total += c.importe_centavos
    litros += Number(c.litros)
    const v = camiones.get(c.vehiculo_id) ?? { id: c.vehiculo_id, nombre: c.vehiculo, centavos: 0, km: 0, medidos: 0 }
    v.centavos += c.importe_centavos
    if (c.km) { v.km += c.km; v.medidos += Number(c.litros) }
    camiones.set(c.vehiculo_id, v)
  }
  return {
    total, litros,
    camiones: [...camiones.values()].map(v => ({ ...v, rinde: v.medidos ? v.km / v.medidos : null })).sort((a, b) => b.centavos - a.centavos),
  }
}

// Con este motivo la caja marca una compra que se corrigió o se quitó por estar mal capturada: ya no cuenta.
const MAL_CAPTURADA = 'Compra mal capturada: ya no cuenta'
export const compraSigueValiendo = compra => !compra.devoluciones_proveedor?.some(d => d.motivo === MAL_CAPTURADA)
