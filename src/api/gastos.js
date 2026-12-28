import { supabase } from '../lib/supabase'
import { esDemo, demo, traerTodo } from './fuente'

/* Gastos y nómina de cada sucursal. Se capturan en la caja del almacén; aquí solo se consultan.
   En la base solo los puede leer el administrador. */

// Gastos del rango [desde, hasta) (ISO). Regresa { filas, total, truncado }.
export async function listarGastos({ desde, hasta, sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarGastos({ desde, hasta, sucursalId })
  return traerTodo(opciones => {
    let consulta = supabase.from('gastos')
      .select('id, folio, sucursal_id, fecha, categoria, tipo, concepto, monto_centavos, nota', opciones)
      .is('eliminado_en', null).gte('fecha', desde).lt('fecha', hasta)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('fecha', { ascending: false }).order('id')
  })
}

// Semanas de sueldo ya pagadas, de las que empiezan entre esos dos días. null si la nube todavía no las guarda.
export async function listarSueldosPagados({ primerDia, ultimoDia, sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarSueldosPagados({ primerDia, ultimoDia, sucursalId })
  try {
    return (await traerTodo(opciones => {
      let consulta = supabase.from('pagos_personal')
        .select('id, usuario_id, sucursal_id, periodo_inicio, importe_centavos', opciones)
        .eq('tipo', 'SUELDO').is('eliminado_en', null).gte('periodo_inicio', primerDia).lte('periodo_inicio', ultimoDia)
      if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
      return consulta.order('id')
    })).filas
  } catch (e) {
    if (e.codigo === 'SIN_TABLAS') return null
    throw e
  }
}

// Nómina de las semanas que empiezan (lunes) entre dos días ('yyyy-mm-dd'), igual que la cuenta la caja.
export async function listarNomina({ primerDia, ultimoDia, sucursalId } = {}) {
  if (esDemo()) return (await demo()).listarNomina({ primerDia, ultimoDia, sucursalId })
  return traerTodo(opciones => {
    let consulta = supabase.from('nomina_semanal')
      .select('id, sucursal_id, usuario_id, semana_inicio, salario_centavos, comida_centavos, usuarios(nombre_completo)', opciones)
      .gte('semana_inicio', primerDia).lte('semana_inicio', ultimoDia)
    if (sucursalId) consulta = consulta.eq('sucursal_id', sucursalId)
    return consulta.order('semana_inicio', { ascending: false }).order('id')
  })
}
