import { listarRutas, listarVehiculos } from './rutas'
import { listarPersonalRuta } from './distribuidores'
import { obtenerAppChoferes } from './descargas'

/* Lo que la Guía necesita para saber qué pasos ya están hechos. Usa las mismas funciones que las
   pantallas (así también funciona en modo demostración). Si algo falla (por ejemplo, la base
   todavía no tiene las tablas de rutas) cuenta como "no hecho" en lugar de romper la Guía. */
export async function obtenerEstadoGuia() {
  const [vehiculos, rutas, personal, app] = await Promise.all([
    listarVehiculos().catch(() => []),
    listarRutas().catch(() => []),
    listarPersonalRuta().catch(() => []),
    obtenerAppChoferes().catch(() => null),
  ])
  return {
    vehiculos: vehiculos.filter(v => v.activo).length,
    rutas: rutas.filter(r => r.activo).length,
    personal: personal.filter(p => p.activo).length,
    telefonos: rutas.reduce((n, r) => n + (r.telefonos ?? []).filter(t => t.activo).length, 0),
    app: Boolean(app),
  }
}
