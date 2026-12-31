import { ordenNatural } from '../utils/fmt'
import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, aErrorDatos, conCache, siExiste } from './fuente'
import { sinRechazados, cajasSinRespaldo, DIAS_AVISO_RESPALDO } from '../lib/calculos'

const porNombre = (campo) => (a, b) => ordenNatural(a[campo], b[campo])

// Sucursales; una es el almacén central (es_almacen = true). Todos los usuarios ligados pueden leerlas.
export function listarSucursales() {
  return conCache('sucursales', 5 * 60_000, async () => {
    if (esDemo()) return (await demo()).listarSucursales()
    const sucursales = await filas(supabase.from('sucursales').select('*').is('eliminado_en', null))
    return sucursales.sort(porNombre('nombre'))
  })
}

// Personas con rol. Un supervisor o cajero solo recibe a los de su sucursal y a sí mismo.
export async function listarUsuarios() {
  if (esDemo()) return (await demo()).listarUsuarios()
  const usuarios = await filas(supabase.from('usuarios').select('*').is('eliminado_en', null))
  return usuarios.sort(porNombre('nombre_completo'))
}

// Versión ligera para contar usuarios por sucursal sin traer todas las columnas.
export async function listarUsuariosSlim() {
  if (esDemo()) return (await demo()).listarUsuarios()
  return filas(supabase.from('usuarios').select('id, sucursal_id, activo').is('eliminado_en', null))
}

// Liga a una persona de `usuarios` con su cuenta de Auth. Solo administrador.
// Antes hay que crear la cuenta en el panel: Authentication → Users → Add user (con Auto Confirm User).
export async function vincularUsuario(usuarioId, correo) {
  if (esDemo()) return (await demo()).vincularUsuario(usuarioId, correo)
  const { error } = await supabase.rpc('vincular_usuario', { p_usuario_id: usuarioId, p_correo: correo })
  if (error) throw aErrorDatos(error)
}

// Cuentas de la app (función cuentas-app de Supabase): la función usa la sesión del administrador.
async function cuentasApp(cuerpo) {
  const { data, error } = await supabase.functions.invoke('cuentas-app', { body: cuerpo })
  if (error) {
    // La función responde { message } con el motivo (usuario repetido, correo de otra persona…).
    let mensaje = error.message
    let contesto = false
    try { mensaje = (await error.context?.json())?.message ?? mensaje; contesto = true } catch { /* sin cuerpo */ }
    throw contesto ? new Error(mensaje) : aErrorDatos({ message: mensaje }, error.context?.status)
  }
  return data
}

// Se cortó la señal a medio guardar y tampoco se pudo revisar cómo quedó
const SIN_SABER = 'Se cortó la conexión y no se sabe si quedó guardado. Revísalo cuando regrese la señal, antes de repetirlo.'

// Alta de una persona con su contraseña de la caja (las mismas reglas que la caja de escritorio).
// Con una ruta como sucursal, es la cuenta del teléfono de ese camión. Solo administrador.
export async function crearPersona({ nombre, usuario, contrasena, rol, sucursalId }) {
  if (esDemo()) return (await demo()).crearPersona({ nombre, usuario, contrasena, rol, sucursalId })
  try {
    return await cuentasApp({ accion: 'crear_persona', nombre, usuario_nuevo: usuario, contrasena_caja: contrasena, rol, sucursal_id: sucursalId })
  } catch (error) {
    // Se cortó la señal: puede que sí se haya creado. Se pregunta antes de decir que no.
    if (error.codigo !== 'RED') throw error
    const hallados = await filas(supabase.from('usuarios').select('id, nombre_completo, rol').eq('usuario', usuario).is('eliminado_en', null))
      .catch(() => { throw new Error(SIN_SABER) })
    const suyo = hallados.find(u => u.nombre_completo === nombre && u.rol === rol)
    if (suyo) return { id: suyo.id }
    throw error
  }
}

// Otra persona guardó un cambio mientras esta ventana estaba abierta
export class CambioDeOtro extends Error {
  constructor(ahora) {
    super('Alguien más acaba de cambiar a esta persona.')
    this.ahora = ahora
  }
}

// Corrige el puesto o la sucursal de una persona. Las mismas reglas que la caja: con una caja abierta no se
// cambia de sucursal, porque vendería con la existencia de una y el corte de otra.
// `antes`: como se veía en la pantalla. Si otra persona ya lo cambió, no se guarda encima: se avisa cómo quedó.
export async function cambiarPuesto(usuarioId, { rol, sucursalId, antes }) {
  if (esDemo()) return (await demo()).cambiarPuesto(usuarioId, { rol, sucursalId })
  if (sucursalId !== antes.sucursalId) {
    const abiertas = await filas(supabase.from('turnos_caja').select('id').eq('usuario_id', usuarioId).eq('estado', 'ABIERTO').limit(1))
    if (abiertas.length) throw new Error('Tiene una caja abierta en su sucursal de ahora. Haz su corte y después cámbialo.')
  }
  const guardar = async () => {
    let consulta = supabase.from('usuarios').update({ rol, sucursal_id: sucursalId }).eq('id', usuarioId).eq('rol', antes.rol)
    consulta = antes.sucursalId ? consulta.eq('sucursal_id', antes.sucursalId) : consulta.is('sucursal_id', null)
    return filas(consulta.select('id'))
  }
  let falla = null
  try { if ((await guardar()).length) return } catch (error) { if (error.codigo !== 'RED') throw error; falla = error }
  // No se guardó, o se cortó la señal: se pregunta cómo quedó
  const [ahora] = await filas(supabase.from('usuarios').select('rol, sucursal_id').eq('id', usuarioId))
    .catch(() => { throw falla ? new Error(SIN_SABER) : new Error('No se pudo guardar el cambio. Intenta de nuevo.') })
  if (ahora?.rol === rol && ahora.sucursal_id === sucursalId) return
  if (falla) throw falla
  if (ahora && (ahora.rol !== antes.rol || ahora.sucursal_id !== antes.sucursalId)) throw new CambioDeOtro(ahora)
  throw new Error('No se pudo guardar el cambio. Vuelve a entrar con tu usuario e intenta de nuevo.')
}

// Crea (o le cambia la contraseña a) la cuenta con la que entra una persona: la del teléfono
// del camión si es de una ruta, si no la del panel web. Ya no hace falta crearla en Supabase.
export async function crearCuenta(usuarioId, correo, contrasena) {
  if (esDemo()) return (await demo()).vincularUsuario(usuarioId, correo)
  return cuentasApp({ accion: 'cuenta', usuario_id: usuarioId, correo, contrasena_nueva: contrasena })
}

// Meta mensual de venta por sucursal (una por año y mes).
export async function listarMetas(dia = new Date()) {
  if (esDemo()) return (await demo()).listarMetas()
  return filas(
    supabase.from('metas_sucursal').select('sucursal_id, meta_centavos')
      .eq('anio', dia.getFullYear()).eq('mes', dia.getMonth() + 1),
  )
}

// Lo que cada sucursal le debe al almacén (cargos menos abonos).
export async function listarSaldosCredito() {
  if (esDemo()) return (await demo()).listarSaldosCredito()
  return filas(supabase.from('v_saldo_credito').select('sucursal_id, saldo_centavos'))
}

/* ── Accesos bloqueados: alguien quiso entrar a una caja fuera de su horario ──── */
export async function listarBloqueos() {
  if (esDemo()) return []
  const pendientes = await filas(supabase.from('bloqueos_acceso')
    .select('id, folio, motivo, detalle, fecha, usuario_id, estado')
    .eq('estado', 'PENDIENTE').order('fecha', { ascending: false }).limit(500))
  if (!pendientes.length) return pendientes
  // A los que ya se les dijo que no: siguen pendientes en su caja, pero aquí ya no hay nada que decidir.
  try {
    const rechazados = await filas(supabase.from('rechazos_acceso').select('id').in('id', pendientes.map(b => b.id)))
    return sinRechazados(pendientes, rechazados)
  } catch (e) {
    if (e.codigo === 'SIN_TABLAS') return pendientes
    throw e
  }
}

async function quienSoy() {
  const { data: perfil, error } = await supabase.rpc('mi_perfil')
  if (error) throw aErrorDatos(error)
  const yo = Array.isArray(perfil) ? perfil[0] : perfil
  if (!yo?.id) throw new Error('No se pudo saber quién eres. Vuelve a iniciar sesión.')
  return yo
}

/** Hoy no entra; mañana entra a su hora sin pedir permiso. El motivo lo lee en su caja. */
export async function noDejarEntrar(bloqueo, motivo) {
  if (esDemo()) return
  const yo = await quienSoy()
  if (yo.id === bloqueo.usuario_id) throw new Error('No puedes decidir sobre tu propio acceso.')
  const actual = await filas(supabase.from('bloqueos_acceso').select('id').eq('id', bloqueo.id).eq('estado', 'PENDIENTE'))
  if (!actual.length) throw new Error('Ese acceso ya lo había resuelto alguien más.')
  // Si otro administrador ya lo negó, vale su motivo: es el que esa persona ya leyó
  const negado = await filas(supabase.from('rechazos_acceso').select('usuario_id').eq('id', bloqueo.id))
  if (negado.some(n => n.usuario_id !== yo.id)) throw new Error('Alguien más ya decidió que hoy no entra.')
  const ahora = new Date().toISOString()
  const { error } = await supabase.from('rechazos_acceso')
    .upsert({ id: bloqueo.id, motivo: motivo.trim(), rechazado_en: ahora, usuario_id: yo.id, actualizado_en: ahora })
  if (!error) return
  const falla = aErrorDatos(error)
  if (falla.codigo !== 'RED') throw falla
  const quedo = await filas(supabase.from('rechazos_acceso').select('id').eq('id', bloqueo.id)).catch(() => { throw new Error(SIN_SABER) })
  if (!quedo.length) throw falla
}

/** Le da acceso una vez: la caja de esa persona lo recibe en su siguiente sincronización. */
export async function darAcceso(bloqueo) {
  if (esDemo()) return
  const yo = await quienSoy()
  if (yo.id === bloqueo.usuario_id) throw new Error('No puedes darte acceso a ti mismo.')
  const negado = await siExiste(filas(supabase.from('rechazos_acceso').select('id').eq('id', bloqueo.id)))
  if (negado?.length) throw new Error('Alguien más ya decidió que hoy no entra. Si cambiaron de idea, dale el acceso en la caja del almacén.')
  let falla = null
  try {
    const dados = await filas(supabase.from('bloqueos_acceso')
      .update({ estado: 'AUTORIZADO', autorizado_por: yo.id, autorizado_en: new Date().toISOString() })
      .eq('id', bloqueo.id).eq('estado', 'PENDIENTE').select('id'))
    if (dados.length) return
  } catch (error) {
    if (error.codigo !== 'RED') throw error
    falla = error
  }
  // Se cortó la señal, o ya no estaba pendiente: quizá sí lo dio esta misma persona. Se pregunta cómo quedó.
  const [ahora] = await filas(supabase.from('bloqueos_acceso').select('estado, autorizado_por').eq('id', bloqueo.id))
    .catch(() => { throw falla ? new Error(SIN_SABER) : new Error('No se pudo revisar cómo quedó. Actualiza la lista.') })
  if (ahora?.autorizado_por === yo.id && ahora.estado !== 'PENDIENTE') return
  throw falla ?? new Error('Ese acceso ya lo había resuelto alguien más.')
}

/* ── Estado de las computadoras de caja (cada una avisa a la nube cada minuto) ──── */
export async function estadoCajas() {
  if (esDemo()) return []
  const { data, error } = await supabase.rpc('estado_cajas')
  if (error) throw aErrorDatos(error)
  return data ?? []
}

/** Computadoras que llevan días sin poder guardar su respaldo (lo anota cada una en la bitácora). */
export async function listarSinRespaldo() {
  if (esDemo()) return []
  const desde = new Date(Date.now() - DIAS_AVISO_RESPALDO * 86400_000).toISOString()
  return cajasSinRespaldo(await filas(supabase.from('bitacora')
    .select('entidad_id, accion, descripcion, fecha')
    .eq('entidad', 'respaldos').gte('fecha', desde)
    .order('fecha', { ascending: false }).limit(500)))
}
