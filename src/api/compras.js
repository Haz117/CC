import { supabase } from '../lib/supabase'
import { compraSigueValiendo } from '../lib/calculos'
import { esDemo, demo, traerTodo, aErrorDatos } from './fuente'

/* Compras a proveedores que se capturan en la caja del almacén. Aquí solo se consultan. */

// Notas de compra del rango [desde, hasta) (ISO). Regresa { filas, total, truncado }.
export async function listarCompras({ desde, hasta } = {}) {
  if (esDemo()) return (await demo()).listarCompras({ desde, hasta })
  const todas = await traerTodo(opciones => {
    let consulta = supabase.from('compras')
      .select('id, folio, fecha, documento, total_centavos, notas, proveedor_id, proveedores(nombre), compra_detalle(id), devoluciones_proveedor(motivo)', opciones)
    if (desde) consulta = consulta.gte('fecha', desde)
    if (hasta) consulta = consulta.lt('fecha', hasta)
    return consulta.order('fecha', { ascending: false }).order('id')
  })
  const filas = todas.filas.filter(compraSigueValiendo)
  return { ...todas, filas, total: todas.total - (todas.filas.length - filas.length) }
}

// Los productos de una compra, en el orden en que se capturaron.
export async function listarRenglonesCompra(compraId) {
  if (esDemo()) return (await demo()).listarRenglonesCompra(compraId)
  const { data, error } = await supabase.from('compra_detalle')
    .select('id, renglon, cantidad_pagada, cantidad_bonificada, costo_unitario_centavos, importe_centavos, productos(nombre, unidad), presentaciones(nombre)')
    .eq('compra_id', compraId).order('renglon')
  if (error) throw aErrorDatos(error)
  return data ?? []
}
