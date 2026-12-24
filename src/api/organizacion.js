import { supabase } from '../lib/supabase'
import { esDemo, demo, filas, aErrorDatos, conCache } from './fuente'

const porNombre = (campo) => (a, b) => String(a[campo] ?? '').localeCompare(String(b[campo] ?? ''), 'es')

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
    try { mensaje = (await error.context?.json())?.message ?? mensaje } catch { /* sin cuerpo */ }
    throw new Error(mensaje)
  }
  return data
}

// Alta de una persona con su contraseña de la caja (las mismas reglas que la caja de escritorio).
// Con una ruta como sucursal, es la cuenta del teléfono de ese camión. Solo administrador.
export async function crearPersona({ nombre, usuario, contrasena, rol, sucursalId }) {
  if (esDemo()) return (await demo()).crearPersona({ nombre, usuario, contrasena, rol, sucursalId })
  return cuentasApp({ accion: 'crear_persona', nombre, usuario_nuevo: usuario, contrasena_caja: contrasena, rol, sucursal_id: sucursalId })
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
