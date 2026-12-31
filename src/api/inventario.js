import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, traerTodo, siExiste, SIN_TOPE } from './fuente'
import { listarSucursales } from './organizacion'
import { pedidosQueFaltan } from '../lib/calculos'
import { diaLocal } from '../utils/fmt'
import { juntarMermas, MOTIVOS_DE_PERDIDA } from '../utils/mermas'

// Catálogo con su categoría y sus presentaciones (granel, pieza, caja).
// No se borra nada: en catálogos se filtra `activo = true` y `eliminado_en is null`.
export async function listarProductos() {
  if (esDemo()) return (await demo()).listarProductos()
  const { filas: productos } = await traerTodo(opciones =>
    supabase.from('productos')
      .select(`id, clave, nombre, unidad, categoria_id,
        categorias(nombre, color),
        presentaciones(id, nombre, tipo, factor, codigo_barras, es_principal, activo)`, opciones)
      .eq('activo', true).is('eliminado_en', null)
      .order('nombre').order('id'),
  SIN_TOPE)
  return productos
}

// Existencia por producto y sucursal, en la unidad del producto (piezas o kilos).
export async function listarExistencias({ sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarExistencias({ sucursalId })
  const { filas: existencias } = await traerTodo(opciones => {
    let consulta = supabase.from('v_existencias').select('producto_id, sucursal_id, existencia', opciones)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('producto_id').order('sucursal_id')
  }, SIN_TOPE)
  return existencias
}

// Lo que ya caducó y sigue ahí, por producto y sucursal.
export async function listarCaducadoPorSucursal({ sucursalId } = {}) {
  if (esDemo()) return []
  const r = await siExiste(traerTodo(opciones => {
    let consulta = supabase.from('v_caducado').select('producto_id, sucursal_id, existencia', opciones)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('producto_id').order('sucursal_id')
  }, SIN_TOPE))
  return r?.filas ?? []
}

// Lo que una tienda dejó de vender: conserva su mínimo, pero ya no se le surte.
async function listarSuspendidos(sucursalId) {
  const r = await siExiste(traerTodo(opciones => {
    let consulta = supabase.from('suspensiones_sucursal').select('producto_id, sucursal_id', opciones).not('suspendido_en', 'is', null)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('id')
  }, SIN_TOPE))
  return new Set((r?.filas ?? []).map(s => `${s.producto_id}|${s.sucursal_id}`))
}

// Mínimo y máximo por producto y sucursal, para marcar lo que está bajo el mínimo.
export async function listarLimites({ sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarLimites({ sucursalId })
  const { filas: limites } = await traerTodo(opciones => {
    let consulta = supabase.from('limites_sucursal').select('*', opciones)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('producto_id').order('sucursal_id')
  }, SIN_TOPE)
  // Una sucursal cerrada conserva sus mínimos: sin quitarlos, todo lo suyo salía «Crítico»
  const [sucursales, suspendidos] = await Promise.all([listarSucursales(), listarSuspendidos(sucursalId)])
  const abiertas = new Set(sucursales.filter(s => s.activo !== false).map(s => s.id))
  return limites.filter(l => abiertas.has(l.sucursal_id) && !suspendidos.has(`${l.producto_id}|${l.sucursal_id}`)) // esta tabla no tiene borrado lógico (ni `activo` ni `eliminado_en`)
}

// De 100 en 100: los identificadores van en la dirección de la consulta y muchos no caben.
async function porPartes(ids, crear) {
  const partes = []
  for (let i = 0; i < ids.length; i += 100) partes.push(ids.slice(i, i + 100))
  const listas = await Promise.all(partes.map(parte => traerTodo(opciones => crear(parte, opciones), SIN_TOPE)))
  return listas.flatMap(l => l.filas)
}

// Lo que ya caducó y sigue en las tiendas, de esos productos, y todas sus entradas caducadas.
async function listarCaducado(productos) {
  const lotes = await porPartes(productos, (parte, opciones) => supabase.from('caducidades_lote')
    .select('id, lotes!inner(producto_id, sucursal_id)', opciones)
    .lt('caduca_el', diaLocal()).in('lotes.producto_id', parte).order('id'))
  const loteDe = new Map(lotes.map(l => [l.id, l.lotes]))
  const quedan = await porPartes([...loteDe.keys()], (parte, opciones) => supabase.from('v_existencias_lote')
    .select('lote_id, existencia', opciones).in('lote_id', parte).neq('existencia', 0).order('lote_id'))
  return { lotes: loteDe, quedan: quedan.map(q => ({ ...loteDe.get(q.lote_id), existencia: q.existencia })) }
}

// Pedidos que la caja generó cuando un producto bajó del mínimo y que todavía hacen falta, igual que los enseña la caja.
export async function listarOrdenesPendientes() {
  if (esDemo()) return (await demo()).listarOrdenesPendientes()
  const { filas: ordenes } = await traerTodo(opciones => supabase.from('ordenes_reabastecimiento')
    .select('*, productos!inner(activo)', opciones)
    .eq('estado', 'PENDIENTE').eq('productos.activo', true).order('id'), SIN_TOPE)
  if (!ordenes.length) return []
  const productos = [...new Set(ordenes.map(o => o.producto_id))]
  const [limites, existencias, caducado] = await Promise.all([
    porPartes(productos, (parte, opciones) => supabase.from('limites_sucursal')
      .select('producto_id, sucursal_id, minimo, maximo', opciones).in('producto_id', parte)
      .order('producto_id').order('sucursal_id')),
    porPartes(productos, (parte, opciones) => supabase.from('v_existencias')
      .select('producto_id, sucursal_id, existencia', opciones).in('producto_id', parte)
      .order('producto_id').order('sucursal_id')),
    listarCaducado(productos),
  ])
  const datos = { ordenes: ordenes.map(({ productos: _, ...o }) => o), limites, existencias, caducado: caducado.quedan }
  // El resto de un surtido se da por cumplido si la tienda ya se llenó: solo de esos (son pocos) se ve qué ha pasado.
  const restos = pedidosQueFaltan(datos).filter(o => o.creado_en
    && ordenes.some(x => x.id === o.id && Number(x.existencia) > Number(x.minimo)))
  const movimientos = (await Promise.all(restos.map(o => traerTodo(opciones => supabase.from('movimientos_inventario')
    .select('producto_id, sucursal_id, lote_id, cantidad, fecha', opciones)
    .eq('producto_id', o.producto_id).eq('sucursal_id', o.sucursal_id).gt('fecha', o.creado_en)
    .order('fecha').order('id'))))).flatMap(x => x.filas).filter(m => !caducado.lotes.has(m.lote_id))
  return pedidosQueFaltan({ ...datos, movimientos })
}

// Producto perdido o dañado, con su costo, contado como en la caja (ver utils/mermas.js).
// Regresa { filas, total }.
export async function listarMermas({ sucursalId, desde, hasta } = {}) {
  if (esDemo()) return (await demo()).listarMermas({ sucursalId, desde, hasta, pagina: 0, porPagina: 100000 })
  const traer = (tabla, filtrar = c => c) => traerTodo(opciones => {
    let consulta = filtrar(supabase.from(tabla)
      .select('id, folio, fecha, cantidad, costo_centavos, motivo, sucursal_id, producto_id, productos(nombre, unidad)', opciones))
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    if (desde) consulta = consulta.gte('fecha', desde)
    if (hasta) consulta = consulta.lt('fecha', hasta)
    return consulta.order('fecha', { ascending: false }).order('id')
  })
  const [mermas, ajustes, camino, regresos] = await Promise.all([
    traer('mermas'),
    traer('ajustes_inventario', c => c.in('motivo', MOTIVOS_DE_PERDIDA)),
    traerTodo(opciones => {
      let c = supabase.from('aclaraciones_surtido')
        .select('id, folio, fecha, cantidad, detalle:recepcion_surtido_detalle!inner(productos(nombre, unidad), lotes(costo_unitario_centavos), recepcion:recepciones_surtido!inner(sucursal_id))', opciones)
        .eq('decision', 'PERDIDA')
      if (sucursalId) c = c.eq('detalle.recepcion.sucursal_id', sucursalId)
      if (desde) c = c.gte('fecha', desde)
      if (hasta) c = c.lt('fecha', hasta)
      return c.order('fecha', { ascending: false }).order('id')
    }),
    traerTodo(opciones => {
      let c = supabase.from('devolucion_sucursal_detalle')
        .select('id, cantidad, costo_centavos, estado_producto, productos(nombre, unidad), devolucion:devoluciones_sucursal!inner(folio, fecha, sucursal_id)', opciones)
        .neq('estado_producto', 'VENDIBLE')
      if (sucursalId) c = c.eq('devolucion.sucursal_id', sucursalId)
      if (desde) c = c.gte('devolucion.fecha', desde)
      if (hasta) c = c.lt('devolucion.fecha', hasta)
      return c.order('id')
    }),
  ])
  return juntarMermas(mermas, ajustes, camino, regresos)
}

// Promociones de hoy y las que vienen. La caja las guarda como un mayoreo que empieza desde la primera pieza (0.001).
export async function listarPromociones({ hoy }) {
  if (esDemo()) return (await demo()).listarPromociones()
  return filas(supabase.from('escalas_precio')
    .select('id, sucursal_id, tipo, descuento_pct, precio_centavos, vigente_desde, vigente_hasta, productos(nombre), presentaciones(nombre)')
    .is('eliminado_en', null).eq('activo', true).lte('cantidad_minima', 0.001)
    .or(`vigente_hasta.is.null,vigente_hasta.gte.${hoy}`).order('vigente_hasta', { nullsFirst: false }).order('id'))
}
