import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, traerTodo, aErrorDatos, conCache, siExiste } from './fuente'
import { inicioDelDia, sumarDias } from '../utils/fmt'

/* Ninguna consulta filtra por sucursal: la base ya lo hace según el usuario.
   Un administrador que quiere ver una sola sucursal manda `sucursalId`.
   Se ordena y filtra por `fecha` (la de la venta), no por `sincronizado_en`:
   una caja que estuvo sin internet sube después ventas con su fecha original. */

// `ventas` tiene tres llaves a `usuarios`, así que hay que decir por cuál columna se pide el cajero.
const ENCABEZADO = `id, folio, fecha, total_centavos, estado, sucursal_id,
  cajero:usuarios!usuario_id(nombre_completo)`

function enRango(consulta, { desde, hasta, sucursalId }) {
  if (desde) consulta = consulta.gte('fecha', desde)
  if (hasta) consulta = consulta.lt('fecha', hasta)
  if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
  return consulta.order('fecha', { ascending: false }).order('id')
}

// Ventas con cajero y pagos en el rango [desde, hasta) (ISO). Regresa { filas, total, truncado }.
export async function listarVentas(filtro = {}) {
  if (esDemo()) return (await demo()).listarVentas(filtro)
  return traerTodo(opciones => enRango(
    supabase.from('ventas').select(`${ENCABEZADO}, venta_pagos(metodo, monto_centavos)`, opciones),
    filtro,
  ))
}

// Solo lo necesario para sumar (tablero y reportes de periodos largos).
export async function listarVentasResumen(filtro = {}, tope) {
  if (esDemo()) return (await demo()).listarVentas(filtro)
  return traerTodo(opciones => enRango(
    supabase.from('ventas').select('id, folio, fecha, total_centavos, estado, sucursal_id', opciones),
    filtro,
  ), { tope })
}

// La suma ya hecha por la nube: un renglón por sucursal y día, quepan o no las ventas. `null` si la nube no la tiene todavía.
const sumadasPorDia = (desde) => siExiste(filas(supabase.rpc('ventas_por_dia', {
  p_desde: desde,
  p_hasta: sumarDias(new Date(desde), 365).toISOString(),
  p_zona: Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Mexico_City',
})))

// Las del mes para las pantallas que se actualizan solas: `porDia` trae el mes sumado y `filas` solo ayer y hoy.
// Si la nube no sabe sumarlas, se traen todas: lo de antes de ayer casi no cambia y se guarda unos minutos.
export async function listarVentasDelMes({ desde }) {
  if (esDemo()) return listarVentasResumen({ desde })
  const ayer = sumarDias(inicioDelDia(), -1).toISOString()
  const [porDia, nuevas] = await Promise.all([sumadasPorDia(desde), listarVentasResumen({ desde: ayer })])
  if (porDia) return { ...nuevas, porDia }
  if (desde >= ayer) return listarVentasResumen({ desde })
  const anteriores = await conCache(`ventas:${desde}:${ayer}`, 10 * 60_000, () => listarVentasResumen({ desde, hasta: ayer }))
  return {
    filas: [...nuevas.filas, ...anteriores.filas],
    total: nuevas.total + anteriores.total,
    truncado: nuevas.truncado || anteriores.truncado,
  }
}

// Un ticket completo: renglones (copian nombre y precio al vender) y pagos.
export async function obtenerTicket(ventaId) {
  if (esDemo()) return (await demo()).obtenerTicket(ventaId)
  const { data, error } = await supabase
    .from('ventas')
    .select(`${ENCABEZADO},
      venta_detalle(renglon, descripcion, unidad, cantidad, precio_unitario_centavos, importe_centavos),
      venta_pagos(metodo, monto_centavos)`)
    .eq('id', ventaId)
    .maybeSingle()
  if (error) throw aErrorDatos(error)
  return data
}

// Lo que se le devolvió a los clientes en el rango. Se resta el día de la devolución, como en la caja.
export async function listarDevoluciones(filtro = {}) {
  if (esDemo()) return (await demo()).listarDevoluciones(filtro)
  const { filas: devoluciones } = await traerTodo(opciones => enRango(
    supabase.from('devoluciones_venta').select('id, folio, fecha, venta_id, sucursal_id, reembolso_centavos', opciones),
    filtro,
  ))
  return devoluciones
}

// Últimas ventas del día, para la actividad en vivo del tablero.
export async function listarUltimasVentas({ desde, limite = 8 } = {}) {
  if (esDemo()) return (await demo()).listarUltimasVentas({ desde, limite })
  return filas(
    supabase.from('ventas').select(ENCABEZADO).gte('fecha', desde)
      .order('fecha', { ascending: false }).limit(limite),
  )
}
