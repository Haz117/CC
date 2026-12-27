import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, traerTodo } from './fuente'
import { listarSucursales } from './organizacion'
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
  )
  return productos
}

// Existencia por producto y sucursal, en la unidad del producto (piezas o kilos).
export async function listarExistencias({ sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarExistencias({ sucursalId })
  const { filas: existencias } = await traerTodo(opciones => {
    let consulta = supabase.from('v_existencias').select('producto_id, sucursal_id, existencia', opciones)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('producto_id').order('sucursal_id')
  })
  return existencias
}

// Mínimo y máximo por producto y sucursal, para marcar lo que está bajo el mínimo.
export async function listarLimites({ sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarLimites({ sucursalId })
  const { filas: limites } = await traerTodo(opciones => {
    let consulta = supabase.from('limites_sucursal').select('*', opciones)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('producto_id').order('sucursal_id')
  })
  // Una sucursal cerrada conserva sus mínimos: sin quitarlos, todo lo suyo salía «Crítico»
  const abiertas = new Set((await listarSucursales()).filter(s => s.activo !== false).map(s => s.id))
  return limites.filter(l => abiertas.has(l.sucursal_id)) // esta tabla no tiene borrado lógico (ni `activo` ni `eliminado_en`)
}

// Pedidos sugeridos que la base generó cuando un producto bajó del mínimo.
export async function listarOrdenesPendientes() {
  if (esDemo()) return (await demo()).listarOrdenesPendientes()
  return filas(supabase.from('ordenes_reabastecimiento').select('*').eq('estado', 'PENDIENTE'))
}

// Producto perdido o dañado, con su costo: las mermas y los ajustes por caducado o dañado, como en la caja.
// Regresa { filas, total }.
export async function listarMermas({ sucursalId, desde, hasta } = {}) {
  if (esDemo()) return (await demo()).listarMermas({ sucursalId, desde, hasta, pagina: 0, porPagina: 100000 })
  const traer = (tabla, filtrar = c => c) => traerTodo(opciones => {
    let consulta = filtrar(supabase.from(tabla)
      .select('id, folio, fecha, cantidad, costo_centavos, motivo, sucursal_id, productos(nombre, unidad)', opciones))
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    if (desde) consulta = consulta.gte('fecha', desde)
    if (hasta) consulta = consulta.lt('fecha', hasta)
    return consulta.order('fecha', { ascending: false }).order('id')
  })
  const [mermas, ajustes] = await Promise.all([
    traer('mermas'),
    traer('ajustes_inventario', c => c.in('motivo', MOTIVOS_DE_PERDIDA)),
  ])
  return juntarMermas(mermas, ajustes)
}

// Promociones de hoy y las que vienen. La caja las guarda como un mayoreo que empieza desde la primera pieza (0.001).
export async function listarPromociones({ hoy }) {
  if (esDemo()) return (await demo()).listarPromociones()
  return filas(supabase.from('escalas_precio')
    .select('id, sucursal_id, tipo, descuento_pct, precio_centavos, vigente_desde, vigente_hasta, productos(nombre), presentaciones(nombre)')
    .is('eliminado_en', null).eq('activo', true).lte('cantidad_minima', 0.001)
    .or(`vigente_hasta.is.null,vigente_hasta.gte.${hoy}`).order('vigente_hasta', { nullsFirst: false }).order('id'))
}
