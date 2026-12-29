import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, aErrorDatos, siExiste, conCache } from './fuente'
import { listarOrdenesPendientes } from './inventario'
import { listarBloqueos, estadoCajas, listarSinRespaldo } from './organizacion'
import { alertasRuta, esperaPermiso, cajasConProblema } from '../lib/calculos'

// Auditoría de cada acción, con folio único. Regresa { filas, total }.
export async function listarBitacora({ pagina = 0, porPagina = 25, sucursalId, acciones } = {}) {
  if (esDemo()) return (await demo()).listarBitacora({ pagina, porPagina, sucursalId, acciones })
  let consulta = supabase.from('bitacora').select('*', { count: 'exact' })
  if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
  if (acciones) consulta = consulta.in('accion', acciones)
  const { data, error, count } = await consulta
    .order('fecha', { ascending: false })
    .range(pagina * porPagina, (pagina + 1) * porPagina - 1)
  if (error) throw aErrorDatos(error)
  return { filas: data ?? [], total: count ?? data?.length ?? 0 }
}

// Cuenta filas sin traerlas. Si el rol no puede ver la tabla la base regresa 0, no un error.
const contar = (consulta) => siExiste((async () => {
  const { count, error, status } = await consulta
  if (error || status >= 400) throw aErrorDatos(error, status)
  return count ?? 0
})())

// Cortes de días anteriores que apenas llegaron hoy (la caja cerró sin internet) y no cuadraron: sin esto nadie se entera.
export async function contarCortesTarde({ hoy }) {
  if (esDemo()) return 0
  const desde = new Date(new Date(hoy).getTime() - 30 * 86400_000).toISOString()
  return contar(supabase.from('turnos_caja').select('id', { count: 'exact', head: true }).eq('estado', 'CERRADO')
    .neq('diferencia_centavos', 0).lt('cerrado_en', hoy).gte('cerrado_en', desde).gte('sincronizado_en', hoy))
}

// Avisos del encabezado y del menú: conteos baratos sobre tablas que cambian en vivo.
export async function contarAvisos({ hoy }) {
  if (esDemo()) return (await demo()).contarAvisos({ hoy })
  const cabeza = { count: 'exact', head: true }
  const [ordenesPendientes, canceladasHoy, cortesMal, cajasAbiertas, enviosConError, chequeosCriticos, cortesTarde, fueraDeHorario, cajas, sinRespaldo] = await Promise.all([
    // La misma lista que Inventario: aquí un conteo directo sumaba pedidos que la caja ya quitó
    listarOrdenesPendientes().then(lista => lista.length),
    contar(supabase.from('ventas').select('id', cabeza).eq('estado', 'CANCELADA').gte('fecha', hoy)),
    siExiste(filas(supabase.from('turnos_caja').select('id, diferencia_centavos').eq('estado', 'CERRADO')
      .neq('diferencia_centavos', 0).gte('cerrado_en', hoy).limit(1000))),
    contar(supabase.from('turnos_caja').select('id', cabeza).eq('estado', 'ABIERTO')),
    // Rutas (si la base aún no tiene sus tablas, contar() regresa null y no hay aviso)
    contar(supabase.from('ruta_envios').select('id', cabeza).eq('estado', 'ERROR')),
    contar(supabase.from('chequeos').select('id', cabeza).eq('resultado', 'FALLA_CRITICA').gte('fecha', hoy)),
    contarCortesTarde({ hoy }),
    siExiste(listarBloqueos()).then(lista => lista?.length ?? 0),
    // Cambian despacio: con muchas ventas seguidas no se vuelven a pedir en cada una
    conCache('avisos:cajas', 60_000, () => siExiste(estadoCajas())),
    conCache('avisos:respaldos', 300_000, () => siExiste(listarSinRespaldo())),
  ])
  // Choferes que esperan permiso para salir (si la nube aún no tiene la revisión, ninguno)
  const pedidos = await siExiste(filas(supabase.rpc('ruta_pedidos_panel', { p_dias: 7 })))
  const porContestar = (pedidos ?? []).filter(esperaPermiso).length
  // Camiones en ruta sin señal o sin cerrar: pocas filas (solo las abiertas); si no hay tablas, sin aviso
  const abiertas = await siExiste(filas(supabase.from('v_ruta_jornadas')
    .select('estado, salida, ultima_ubicacion_en').eq('estado', 'EN_RUTA')))
  const { sinSenal, sinCerrar } = alertasRuta(abiertas ?? [])
  return {
    ordenesPendientes, canceladasHoy, cajasAbiertas, enviosConError, chequeosCriticos, sinSenal, sinCerrar, porContestar, cortesTarde, fueraDeHorario,
    cortesConDiferencia: cortesMal?.length ?? null,
    faltanteCortes: (cortesMal ?? []).reduce((s, c) => s + Math.min(0, c.diferencia_centavos), 0),
    cajasConProblema: cajasConProblema(cajas),
    sinRespaldo: sinRespaldo?.length ?? 0,
  }
}
