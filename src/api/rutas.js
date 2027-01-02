import { ordenNatural } from '../utils/fmt'
import { marcarDeshechas } from '../utils/mermas'
import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, traerTodo, aErrorDatos } from './fuente'

/* Ventas en ruta: lo que suben los teléfonos de los camiones (app cremeria-ruta).
   Las tablas, vistas y funciones están en la migración 20261223090000_venta_en_ruta.sql de la base
   (cremeriaChinos/supabase/migrations). Mientras no se aplique, la base responde que no existen y las
   pantallas lo dicen (código SIN_TABLAS).
   La ruta es una sucursal (inventario, ventas, folios); el vehículo va aparte y cada jornada dice qué
   vehículo salió en qué ruta. Todo se escribe con funciones que revisan que quien llama sea administrador. */

const rpc = async (nombre, parametros) => {
  const { data, error } = await supabase.rpc(nombre, parametros)
  if (error) throw aErrorDatos(error)
  return data
}

// Jornadas que salieron en el periodo, más las que siguen en ruta aunque hayan salido antes.
export async function listarJornadas({ desde, hasta, sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarJornadas({ desde, hasta, sucursalId })
  // Con 15 rutas son más de 1,000 jornadas en tres meses: se piden todas, por partes
  const { filas: jornadas } = await traerTodo(opciones => {
    let consulta = supabase.from('v_ruta_jornadas').select('*', opciones)
      .or(`estado.eq.EN_RUTA,and(salida.gte."${desde}",salida.lt."${hasta}")`)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('salida', { ascending: false }).order('jornada_id')
  })
  return jornadas
}

// Ventas de una jornada, la más reciente primero, con su estado final y el ticket que se entregó.
export async function listarVentasDeJornada(jornadaId) {
  if (esDemo()) return (await demo()).listarVentasDeJornada(jornadaId)
  return filas(
    supabase.from('v_ruta_ventas')
      .select('id, folio, fecha, total_centavos, estado, metodo, ticket, motivo_cancelacion, lat, lng, detalle')
      .eq('jornada_id', jornadaId)
      .order('fecha', { ascending: false }),
  )
}

// Buscar una venta de ruta por su folio (el código de barras que enseña el teléfono), con su jornada.
export async function buscarVentaRuta(folio) {
  const q = folio.trim()
  if (!q) return []
  if (esDemo()) return (await demo()).buscarVentaRuta(q)
  const ventas = await filas(
    supabase.from('v_ruta_ventas').select('id, folio, fecha, total_centavos, estado, jornada_id')
      .ilike('folio', `%${q.replace(/[%_,()]/g, '')}%`).order('fecha', { ascending: false }).limit(10),
  )
  if (!ventas.length) return []
  const jornadas = await filas(supabase.from('v_ruta_jornadas').select('*').in('jornada_id', [...new Set(ventas.map(v => v.jornada_id))]))
  return ventas.map(v => ({ ...v, jornada: jornadas.find(j => j.jornada_id === v.jornada_id) ?? null }))
}

// Merma de una jornada, con su valor a precio de venta. En ruta nadie la autoriza: aquí se revisa.
export async function listarMermasDeJornada(jornadaId) {
  if (esDemo()) return (await demo()).listarMermasDeJornada(jornadaId)
  const mermas = await filas(
    supabase.from('v_ruta_mermas')
      .select('id, fecha, descripcion, cantidad, unidad, motivo, importe_centavos, sucursal_id, producto_id')
      .eq('jornada_id', jornadaId)
      .order('fecha', { ascending: false }),
  )
  if (!mermas.length) return mermas
  // Las que en la caja se deshicieron porque el chofer las apuntó por error.
  const [ultima, primera] = [mermas[0].fecha, mermas.at(-1).fecha].map(f => Date.parse(f))
  return marcarDeshechas(mermas, await filas(
    supabase.from('ajustes_inventario').select('sucursal_id, producto_id, motivo, fecha, cantidad')
      .eq('sucursal_id', mermas[0].sucursal_id).eq('motivo', 'DANO').gt('cantidad', 0)
      .gte('fecha', new Date(primera).toISOString()).lte('fecha', new Date(ultima + 1).toISOString()),
  ))
}

// Puntos del recorrido en orden (uno por minuto en movimiento, uno cada 5 min parado).
export async function listarRecorrido(jornadaId) {
  if (esDemo()) return (await demo()).listarRecorrido(jornadaId)
  const { filas: puntos } = await traerTodo(opciones =>
    supabase.from('ruta_ubicaciones').select('id, lat, lng, precision_m, en', opciones).eq('jornada_id', jornadaId).order('en'),
  )
  return puntos
}

// Chequeo del vehículo con cada punto revisado. Las fotos son privadas: se piden con URL firmada (1 h).
export async function obtenerChequeo(chequeoId) {
  if (esDemo()) return (await demo()).obtenerChequeo(chequeoId)
  const [chequeo] = await filas(
    supabase.from('chequeos')
      .select('id, fecha, kilometraje, resultado, notas, vehiculo:vehiculos(numero_economico, placas), quien:usuarios(nombre_completo), respuestas:chequeo_respuestas(id, punto, critico, estado, comentario, foto)')
      .eq('id', chequeoId),
  )
  if (!chequeo) return null
  const conFoto = chequeo.respuestas.filter(r => r.foto)
  if (conFoto.length) {
    const { data } = await supabase.storage.from('chequeos').createSignedUrls(conFoto.map(r => r.foto), 3600)
    const urls = new Map((data ?? []).map(f => [f.path, f.signedUrl]))
    chequeo.respuestas = chequeo.respuestas.map(r => ({ ...r, foto_url: r.foto ? urls.get(r.foto) ?? null : null }))
  }
  return chequeo
}

// Rutas dadas de alta, con su vehículo habitual y los teléfonos ligados (cuándo subieron algo por última vez).
export async function listarRutas() {
  if (esDemo()) return (await demo()).listarRutas()
  const [rutas, telefonos] = await Promise.all([
    filas(supabase.from('rutas').select('sucursal_id, prefijo, activo, vehiculo_id, actualizado_en, sucursal:sucursales(nombre), vehiculo:vehiculos(numero_economico, placas)')),
    filas(supabase.from('ruta_telefonos').select('id, terminal, nombre, sucursal_id, activo, registrado_en, ultimo_contacto, cuenta:usuarios(nombre_completo, usuario)')),
  ])
  return rutas
    .map(r => ({ ...r, nombre: r.sucursal?.nombre ?? r.prefijo, telefonos: telefonos.filter(t => t.sucursal_id === r.sucursal_id) }))
    .sort((a, b) => ordenNatural(a.nombre, b.nombre))
}

// Alta o cambio de una ruta. Sin sucursalId crea la sucursal de la ruta.
/** Sucursales que tienen computadoras de caja activas: esas no pueden ser ruta. */
export async function sucursalesConCajas() {
  if (esDemo()) return new Set()
  try {
    const { data, error } = await supabase.rpc('estado_cajas')
    if (error) return new Set()
    return new Set((data ?? []).filter(c => c.activo !== false && c.sucursal_id).map(c => c.sucursal_id))
  } catch {
    return new Set()
  }
}

export async function guardarRuta({ sucursalId = null, nombre, prefijo, vehiculoId = null, activo = true }) {
  if (esDemo()) return (await demo()).guardarRuta({ sucursalId, nombre, prefijo, vehiculoId, activo })
  return rpc('ruta_guardar', {
    p_sucursal_id: sucursalId || null, p_nombre: nombre, p_prefijo: prefijo, p_vehiculo_id: vehiculoId || null, p_activo: activo,
  })
}

// Dar de baja (o reactivar) un teléfono: ya no puede subir nada.
export async function cambiarTelefono(id, activo) {
  if (esDemo()) return (await demo()).cambiarTelefono(id, activo)
  return rpc('ruta_cambiar_telefono', { p_id: id, p_activo: activo })
}

// Vehículos, con su último chequeo.
export async function listarVehiculos() {
  if (esDemo()) return (await demo()).listarVehiculos()
  // El último chequeo de cada uno: con los últimos 500 de todos, un camión parado salía como «Nunca»
  const vehiculos = await filas(supabase.from('vehiculos')
    .select('id, numero_economico, placas, marca, modelo, anio, kilometraje, kilometraje_en, notas, activo, chequeos!vehiculo_id(id, fecha, resultado)')
    .is('eliminado_en', null).order('numero_economico')
    .order('fecha', { referencedTable: 'chequeos', ascending: false }).limit(1, { referencedTable: 'chequeos' }))
  return vehiculos.map(({ chequeos, ...v }) => ({ ...v, ultimo_chequeo: chequeos?.[0] ?? null }))
    .sort((a, b) => ordenNatural(a.numero_economico, b.numero_economico))
}

export async function guardarVehiculo({ id = null, numeroEconomico, placas, marca, modelo, anio, kilometraje, notas, activo = true }) {
  if (esDemo()) return (await demo()).guardarVehiculo({ id, numeroEconomico, placas, marca, modelo, anio, kilometraje, notas, activo })
  return rpc('ruta_guardar_vehiculo', {
    p_id: id, p_numero_economico: numeroEconomico, p_placas: placas, p_marca: marca || null, p_modelo: modelo || null,
    p_anio: anio === '' || anio == null ? null : Number(anio),
    p_kilometraje: kilometraje === '' || kilometraje == null ? null : Number(kilometraje),
    p_notas: notas || null, p_activo: activo,
  })
}

// Plantilla del chequeo y si un punto crítico en mal impide salir (lo aplica el teléfono).
export async function listarPuntosChequeo() {
  if (esDemo()) return (await demo()).listarPuntosChequeo()
  const [puntos, config] = await Promise.all([
    filas(supabase.from('chequeo_puntos').select('id, nombre, descripcion, critico, orden, activo').is('eliminado_en', null).order('orden')),
    filas(supabase.from('configuracion_general').select('valor').eq('clave', 'ruta.chequeo_bloquea_salida')),
  ])
  return { puntos, bloqueaSalida: config[0]?.valor === 'SI' }
}

export async function guardarPuntoChequeo({ id = null, nombre, descripcion, critico, orden = null, activo = true }) {
  if (esDemo()) return (await demo()).guardarPuntoChequeo({ id, nombre, descripcion, critico, orden, activo })
  return rpc('ruta_guardar_punto_chequeo', {
    p_id: id, p_nombre: nombre, p_descripcion: descripcion || null, p_critico: critico, p_orden: orden, p_activo: activo,
  })
}

export async function configurarChequeo(bloqueaSalida) {
  if (esDemo()) return (await demo()).configurarChequeo(bloqueaSalida)
  return rpc('ruta_configurar_chequeo', { p_bloquea_salida: bloqueaSalida })
}

// Lo que subió un teléfono y no se pudo pasar a sus tablas (p. ej. un producto que no existe).
// Está guardado: se corrige lo que falta y se reintenta.
export const MAX_ENVIOS = 200
export async function listarEnviosConError() {
  if (esDemo()) return (await demo()).listarEnviosConError()
  return filas(
    supabase.from('ruta_envios')
      .select('id, tipo, creado_en, recibido_en, error, intentos, sucursal:sucursales(nombre)')
      .eq('estado', 'ERROR')
      .order('recibido_en', { ascending: false })
      .limit(MAX_ENVIOS),
  )
}

// El chofer ya no cancela ventas en el teléfono: si hubo un error, la oficina la cancela aquí.
// La mercancía regresa al camión y la jornada se recalcula (migración 20261223140000).
export async function cancelarVentaRuta(id, motivo) {
  if (esDemo()) return (await demo()).cancelarVentaRuta(id, motivo)
  return rpc('ruta_cancelar_venta', { p_venta_id: id, p_motivo: motivo })
}

// Pedidos a sucursales que preparó el almacén: qué camión los lleva y si ya los recibieron.
export async function listarPedidosSucursales(dias = 7) {
  if (esDemo()) return (await demo()).listarPedidosSucursales(dias)
  return (await rpc('ruta_pedidos_panel', { p_dias: dias })) ?? []
}

// Al chofer le falta algo de la carga: aquí se le dice si sale así o la cuenta otra vez (migración 20261229090000).
export async function decidirCarga(id, autorizar, nota) {
  if (esDemo()) return (await demo()).decidirCarga(id, autorizar, nota)
  return rpc('ruta_decidir_carga', { p_carga_id: id, p_autorizar: autorizar, p_nota: nota || null })
}

export async function reprocesarEnvio(id) {
  if (esDemo()) return (await demo()).reprocesarEnvio(id)
  const [resultado] = await rpc('ruta_reprocesar', { p_envio_id: id })
  return resultado
}

// Cargas de gasolina de todos los camiones. Se anotan en la caja; en la base solo las lee el administrador.
export async function listarCombustible() {
  if (esDemo()) return (await demo()).listarCombustible()
  return traerTodo(opciones => supabase.from('cargas_combustible')
    .select('id, fecha, vehiculo_id, vehiculo, kilometraje, litros, importe_centavos, responsable', opciones)
    .is('eliminado_en', null).order('fecha', { ascending: false }).order('id'))
}
