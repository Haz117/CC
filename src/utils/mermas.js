// Lo perdido, igual que «Pérdidas» de la caja y «Quién gana»: las mermas, los ajustes por caducado, dañado o faltante,
// lo que se perdió en el camino y lo que la sucursal regresó dañado o caducado.
// En un ajuste la salida viene en negativo (cantidad y costo): aquí se voltea para sumarla igual que una merma.
const FALTANTE = 'Faltante al contar', CADUCO = 'Caducidad', DANADO = 'Producto dañado'
const MOTIVOS = { CADUCIDAD: CADUCO, DANO: DANADO, FALTANTE, SOBRANTE: `${FALTANTE}: apareció` }
export const MOTIVOS_DE_PERDIDA = Object.keys(MOTIVOS)

// La merma de rebanar o empacar trae el folio de cada venta: para el reporte es un solo motivo
export const motivoDeMerma = (motivo) => (/^Merma de .+ al vender/i.test(motivo ?? '') ? 'Merma al vender'
  : motivo === MOTIVOS.SOBRANTE ? FALTANTE : motivo || 'Sin motivo')

const esConteo = (a) => a.motivo === 'FALTANTE' || a.motivo === 'SOBRANTE'

// Lo que faltó en un conteo y apareció en otro no se perdió. Si al final no falta nada de ese producto, no sale.
function loQueSiFalta(ajustes) {
  const llave = (a) => `${a.sucursal_id}|${a.producto_id}`
  const falta = new Map()
  for (const a of ajustes.filter(esConteo)) falta.set(llave(a), (falta.get(llave(a)) ?? 0) - (a.costo_centavos ?? 0))
  return ajustes.filter(a => !esConteo(a) || falta.get(llave(a)) > 0)
}

// Un ajuste que se deshizo en la caja trae otro igual pero al revés, con la misma fecha: ninguno de los dos sale.
function sinDeshechos(ajustes) {
  const llave = (a, cantidad) => [a.sucursal_id, a.producto_id, a.motivo, Date.parse(a.fecha), cantidad].join('|')
  const todos = new Set(ajustes.map(a => llave(a, a.cantidad)))
  return ajustes.filter(a => !todos.has(llave(a, -a.cantidad)))
}

// La merma que el chofer apuntó por error se deshace en la caja con un «dañado» al revés: mismo lugar, producto, fecha y
// cantidad. Un «dañado» que suma solo puede ser eso.
const llaveDeMerma = (x) => [x.sucursal_id, x.producto_id, Date.parse(x.fecha), Number(x.cantidad)].join('|')
const queDeshacen = (ajustes) => new Set(ajustes.filter(a => a.motivo === 'DANO' && a.cantidad > 0).map(llaveDeMerma))
export function marcarDeshechas(mermas, ajustes) {
  const deshechas = queDeshacen(ajustes)
  return mermas.map(m => ({ ...m, deshecha: deshechas.has(llaveDeMerma(m)) }))
}

const NADA = { filas: [], total: 0 }

export function juntarMermas(mermas, ajustes, camino = NADA, regresos = NADA) {
  const deshechas = queDeshacen(ajustes.filas)
  const reales = mermas.filas.filter(m => !deshechas.has(llaveDeMerma(m)))
  const llaves = new Set(mermas.filas.map(llaveDeMerma))
  const otros = ajustes.filas.filter(a => !(a.motivo === 'DANO' && a.cantidad > 0 && llaves.has(llaveDeMerma(a))))
  const deAjustes = loQueSiFalta(sinDeshechos(otros)).map(a => ({
    ...a, motivo: MOTIVOS[a.motivo] ?? a.motivo, cantidad: -a.cantidad, costo_centavos: -a.costo_centavos,
  }))
  const delCamino = camino.filas.map(({ detalle, ...a }) => ({
    ...a, motivo: 'Se perdió en el camino', sucursal_id: detalle?.recepcion?.sucursal_id, productos: detalle?.productos,
    costo_centavos: Math.round(a.cantidad * (detalle?.lotes?.costo_unitario_centavos ?? 0)),
  }))
  const deRegresos = regresos.filas.map(({ devolucion, estado_producto, ...x }) => ({
    ...x, ...devolucion, id: x.id, motivo: estado_producto === 'CADUCADO' ? CADUCO : DANADO,
  }))
  const partes = [mermas, ajustes, camino, regresos]
  return {
    filas: [...reales, ...deAjustes, ...delCamino, ...deRegresos].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha)),
    total: partes.reduce((s, p) => s + p.total, 0),
    truncado: partes.some(p => p.truncado),
  }
}
