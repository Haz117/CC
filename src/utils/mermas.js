// Lo perdido son dos cosas que la caja guarda aparte: las mermas y los ajustes por caducado o dañado.
// En un ajuste la salida viene en negativo (cantidad y costo): aquí se voltea para sumarla igual que una merma.
const MOTIVOS = { CADUCIDAD: 'Caducidad', DANO: 'Producto dañado' }
export const MOTIVOS_DE_PERDIDA = Object.keys(MOTIVOS)

// La merma de rebanar o empacar trae el folio de cada venta: para el reporte es un solo motivo
export const motivoDeMerma = (motivo) => (/^Merma de .+ al vender/i.test(motivo ?? '') ? 'Merma al vender' : motivo || 'Sin motivo')

export function juntarMermas(mermas, ajustes) {
  const deAjustes = ajustes.filas.map(a => ({
    ...a, motivo: MOTIVOS[a.motivo] ?? a.motivo, cantidad: -a.cantidad, costo_centavos: -a.costo_centavos,
  }))
  return {
    filas: [...mermas.filas, ...deAjustes].sort((a, b) => Date.parse(b.fecha) - Date.parse(a.fecha)),
    total: mermas.total + ajustes.total,
    truncado: Boolean(mermas.truncado || ajustes.truncado),
  }
}
