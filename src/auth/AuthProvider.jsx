import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AuthContext } from './contexto'
import { supabase, supabaseConfigurado, errorConfiguracion, setRecordarSesion, sesionEnElEquipo, olvidarSesion, enlaceVencido } from '../lib/supabase'
import { cerrarCanales } from '../lib/tiempoReal'
import { fijarDemo, esDemo, limpiarCache, demo } from '../api/fuente'
import { olvidarEsteEquipo } from '../api/push'
import { esAdmin } from '../lib/navegacion'
import ConfirmDialog from '../components/ConfirmDialog'
import { fijarDueno, borrarCopias } from '../lib/copiaLocal'
import { pasarCortina } from '../lib/movimiento'

// El último perfil validado, para poder abrir el panel sin señal (solo el de la sesión guardada en
// este equipo; se borra al cerrar sesión). Al volver la conexión se valida de nuevo contra la base.
const PERFIL_GUARDADO = 'perfil-sin-conexion'
const guardarPerfil = (id, perfil) => { try { localStorage.setItem(PERFIL_GUARDADO, JSON.stringify({ id, perfil })) } catch { /* sin almacenamiento */ } }
const perfilGuardado = (id) => {
  try {
    const g = JSON.parse(localStorage.getItem(PERFIL_GUARDADO))
    return g?.id === id ? g.perfil : null
  } catch { return null }
}
// Lo que se buscó y los filtros no se quedan para quien use después este equipo
const olvidarBusquedas = () => {
  try { Object.keys(localStorage).filter(k => k.endsWith('-search')).forEach(k => localStorage.removeItem(k)) } catch { /* sin almacenamiento */ }
}
const olvidarPerfil = () => { try { localStorage.removeItem(PERFIL_GUARDADO) } catch { /* sin almacenamiento */ } }
const esFaltaDeRed = (error) => /no se pudo conectar/i.test(error?.message || '') || navigator.onLine === false

const RECUPERANDO = 'recuperando-contrasena'
const SIN_USUARIO = 'Sin acceso: tu cuenta no está ligada a un usuario activo. Pide a un administrador que te haga tu cuenta en «Usuarios».'
const ES_CAJA     = 'Sin acceso: esta es la cuenta de una caja de escritorio y no sirve en esta página.'
const NO_ES_ADMIN = 'Sin acceso: esta página es solo para el administrador.'

// El modo demostración solo se ofrece si no hay conexión configurada, o si se pide a propósito.
const demoDisponible = !supabaseConfigurado || import.meta.env.VITE_MODO_DEMO === 'true'

class AccesoDenegado extends Error {}

// De la contraseña al panel con la animación de entrada. Al volver a abrir la página ya con sesión no hay
// pantalla de acceso de dónde salir: se pone directo.
const conEntrada = (poner) => {
  const marca = document.querySelector('.acceso-marca')
  if (!marca) return poner()
  return pasarCortina(poner, {
    marca, color: '#B45309',
    lista: () => !document.querySelector('.page-loader') && document.getElementById('main-content')?.textContent.trim(),
  })
}

// Sin internet y con la sesión vencida, Auth insiste medio minuto en renovarla antes de contestar: no se le espera.
const conLimite = (promesa, ms = 4000) => Promise.race([
  promesa.catch(error => ({ error })),
  new Promise(listo => setTimeout(() => listo({ error: new Error('Tardó demasiado') }), ms)),
])

function mensajeAuth(error) {
  const texto = error?.message || ''
  if (/invalid login credentials/i.test(texto)) return 'Usuario o contraseña incorrectos.'
  if (/email not confirmed/i.test(texto))       return 'La cuenta aún no está confirmada. Pide a un administrador que la active.'
  if (/rate limit|too many/i.test(texto))       return 'Demasiados intentos. Espera un momento e inténtalo de nuevo.'
  if (/different from the old/i.test(texto))    return 'La nueva contraseña debe ser distinta a la anterior.'
  if (/weak|easy to guess|pwned/i.test(texto))  return 'Es muy fácil de adivinar. Usa otra.'
  if (/at least|password should/i.test(texto)) return 'La contraseña debe tener al menos 8 letras o números.'
  if (/session.*missing|session.*not found|not authenticated/i.test(texto)) return 'Tu sesión ya venció. Vuelve a entrar e intenta de nuevo.'
  if (/failed to fetch|networkerror|load failed/i.test(texto)) return 'No se pudo conectar. Revisa tu conexión a internet.'
  return texto || 'No se pudo completar la operación.'
}

// Le pregunta a la base quién es el usuario de la sesión: su rol y su sucursal.
async function consultarPerfil() {
  const { data, error } = await supabase.rpc('mi_perfil')
  if (error) throw new Error(mensajeAuth(error))
  const perfil = Array.isArray(data) ? data[0] : data
  if (!perfil) throw new AccesoDenegado(SIN_USUARIO)
  // Las cuentas de las cajas ven y cambian todas las sucursales: la web nunca entra con una.
  if (perfil.tipo !== 'USUARIO') throw new AccesoDenegado(ES_CAJA)
  // La web consume los datos de todas las sucursales y el almacén: eso solo lo ve el administrador.
  if (!esAdmin(perfil)) throw new AccesoDenegado(NO_ES_ADMIN)
  return perfil
}

export default function AuthProvider({ children }) {
  const [estado, setEstado]           = useState(supabaseConfigurado ? 'cargando' : 'fuera') // cargando | fuera | dentro
  const [perfil, setPerfil]           = useState(null)
  const [aviso, setAviso]             = useState(enlaceVencido ? 'Ese enlace ya venció o ya se usó. Pide otro en «¿Olvidaste tu contraseña?».' : null)
  // Se recuerda en esta pestaña: al recargar a la mitad entraba al panel sin pedir la contraseña nueva
  const [recuperando, ponerRecuperando] = useState(() => { try { return sessionStorage.getItem(RECUPERANDO) === '1' } catch { return false } })
  const setRecuperando = useCallback((si) => {
    ponerRecuperando(si)
    try { if (si) sessionStorage.setItem(RECUPERANDO, '1'); else sessionStorage.removeItem(RECUPERANDO) } catch { /* sin almacenamiento */ }
  }, [])
  const recuperandoRef = useRef(recuperando)
  useEffect(() => { recuperandoRef.current = recuperando }, [recuperando])
  const cuenta  = useRef(null) // id de Auth cuyo perfil ya está validado
  const enCurso = useRef(null)
  const entrarRef = useRef(null)
  const porValidar = useRef(false) // se entró con lo guardado: falta confirmarlo con la nube
  const cerrada = useRef(false) // la persona cerró su sesión: nada que venga en camino la vuelve a abrir

  const salir = useCallback(() => {
    cuenta.current = null
    porValidar.current = false
    setPerfil(null)
    setRecuperando(false)
    setEstado('fuera')
    limpiarCache()
    cerrarCanales()
    olvidarPerfil()
    olvidarBusquedas()
    borrarCopias().catch(() => {})
  }, [setRecuperando])

  // Valida la sesión contra mi_perfil(). Si la cuenta no puede entrar, cierra la sesión.
  const entrar = useCallback((sesion) => {
    if (cerrada.current) return Promise.resolve()
    if (enCurso.current?.id === sesion.user.id) return enCurso.current.promesa

    const promesa = (async () => {
      try {
        const nuevo = { ...(await consultarPerfil()), correo: sesion.user.email }
        if (cerrada.current) return
        if (cuenta.current !== sesion.user.id) limpiarCache()
        cuenta.current = sesion.user.id
        porValidar.current = false
        fijarDueno(sesion.user.id)
        guardarPerfil(sesion.user.id, nuevo)
        // En las revalidaciones el perfil casi nunca cambia: se conserva el objeto para no repintar todo.
        const poner = () => {
          if (cerrada.current) return
          setPerfil(previo => (previo && JSON.stringify(previo) === JSON.stringify(nuevo) ? previo : nuevo))
          setAviso(null)
          setEstado('dentro')
        }
        if (recuperandoRef.current) poner() // la que sigue es escribir la contraseña nueva, no el panel
        else await conEntrada(poner)
      } catch (error) {
        if (cerrada.current) return
        if (error instanceof AccesoDenegado) {
          setAviso(error.message)
          await supabase.auth.signOut()
        } else if (cuenta.current === null && esFaltaDeRed(error) && perfilGuardado(sesion.user.id)) {
          // Sin señal al abrir: se entra con el último perfil validado y las copias del equipo
          cuenta.current = sesion.user.id
          fijarDueno(sesion.user.id)
          setPerfil(perfilGuardado(sesion.user.id))
          setAviso(null)
          setEstado('dentro')
          // Al volver la señal se valida de nuevo (si le quitaron el acceso, aquí se cierra la sesión)
          window.addEventListener('online', () => { cuenta.current = null; entrarRef.current?.(sesion).catch(() => {}) }, { once: true })
          return
        } else if (cuenta.current === null) {
          setAviso(error.message)
          setEstado('fuera')
        }
        throw error
      } finally {
        enCurso.current = null
      }
    })()

    enCurso.current = { id: sesion.user.id, promesa }
    return promesa
  }, [])
  useEffect(() => { entrarRef.current = entrar }, [entrar])

  // Sin señal y con la sesión vencida (dura 1 hora): se entra con el último perfil validado y las copias del
  // equipo. Al volver la señal se renueva y se valida; si ya no vale, se cierra.
  const entrarConLoGuardado = useCallback(() => {
    if (cerrada.current) return false
    const sesion = sesionEnElEquipo()
    const conocido = sesion && perfilGuardado(sesion.user.id)
    if (!conocido) return false
    cuenta.current = sesion.user.id
    porValidar.current = true
    fijarDueno(sesion.user.id)
    setPerfil(conocido)
    setAviso(null)
    setEstado('dentro')
    window.addEventListener('online', async () => {
      const { data } = await supabase.auth.getSession()
      if (data.session) entrarRef.current?.(data.session).catch(() => {})
    }, { once: true })
    return true
  }, [])
  // supabase-js insiste medio minuto en renovar una sesión vencida antes de contestar: no se le espera
  useEffect(() => {
    if (!supabase) return
    const reloj = setTimeout(() => { if (cuenta.current === null && !enCurso.current && !esDemo()) entrarConLoGuardado() }, 2500)
    return () => clearTimeout(reloj)
  }, [entrarConLoGuardado])

  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((evento, sesion) => {
      // Se difiere: llamar a supabase dentro de este callback bloquea al cliente de Auth.
      setTimeout(() => {
        if (evento === 'SIGNED_OUT') {
          if (esDemo()) return
          // Venció sola: se dice por qué volvió al inicio (si ya hay otro aviso, manda ese)
          if (!cerrada.current) setAviso(a => a ?? 'Tu sesión terminó. Vuelve a entrar.')
          salir()
          return
        }
        if (evento === 'PASSWORD_RECOVERY') { cerrada.current = false; setRecuperando(true) }
        // Se cerró la sesión mientras se estaba renovando: la renovada también se quita
        if (cerrada.current) { if (sesion) olvidarSesion(); return }
        if (!sesion) {
          if (evento !== 'INITIAL_SESSION') return
          if (cuenta.current === null && !entrarConLoGuardado()) setEstado('fuera')
          return
        }
        // Al entrar, al restaurar la sesión y en cada renovación (cada hora) se vuelve a validar el perfil.
        if (evento === 'TOKEN_REFRESHED' || porValidar.current || sesion.user.id !== cuenta.current) entrar(sesion).catch(() => {})
      }, 0)
    })
    return () => data.subscription.unsubscribe()
  }, [entrar, salir, entrarConLoGuardado, setRecuperando])

  const iniciarSesion = useCallback(async (correo, contrasena, recordar) => {
    setRecordarSesion(recordar)
    cerrada.current = false
    const { data, error } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena })
    if (error) throw new Error(mensajeAuth(error))
    if (cuenta.current !== data.user.id) await entrar(data.session)
  }, [entrar])

  const cerrarSesion = useCallback(async () => {
    if (esDemo()) {
      fijarDemo(null)
      salir()
      return
    }
    // Este equipo deja de recibir los avisos push de quien sale (puede ser una computadora compartida)
    await olvidarEsteEquipo()
    // El siguiente que entre aquí decide si quiere avisos
    try { localStorage.removeItem('notificaciones:activas') } catch { /* sin almacenamiento */ }
    cerrada.current = true
    const { error } = await conLimite(supabase.auth.signOut())
    // Sin internet no se puede avisar al servidor: se cierra al menos en este dispositivo.
    if (error) olvidarSesion()
    salir()
  }, [salir])

  // Los botones de «Cerrar sesión» preguntan: están junto a otros y un toque de más sacaba a la persona
  const [preguntando, setPreguntando] = useState(false)
  const preguntarSalida = useCallback(() => setPreguntando(true), [])

  const recuperarContrasena = useCallback(async (correo) => {
    const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: window.location.origin })
    if (error) throw new Error(mensajeAuth(error))
  }, [])

  const cambiarContrasena = useCallback(async (nueva) => {
    if (esDemo()) return
    const { error } = await supabase.auth.updateUser({ password: nueva })
    if (error) throw new Error(mensajeAuth(error))
    setRecuperando(false)
  }, [setRecuperando])

  const entrarDemo = useCallback(async () => {
    const { PERFIL_DEMO } = await demo()
    fijarDemo(PERFIL_DEMO)
    await conEntrada(() => {
      setPerfil({ ...PERFIL_DEMO, correo: 'demo@cremeria.mx', demo: true })
      setAviso(null)
      setEstado('dentro')
    })
  }, [])

  const valor = useMemo(() => ({
    estado, perfil, aviso, recuperando,
    modoDemo: Boolean(perfil?.demo),
    demoDisponible, supabaseConfigurado, errorConfiguracion,
    limpiarAviso: () => setAviso(null),
    iniciarSesion, cerrarSesion, preguntarSalida, recuperarContrasena, cambiarContrasena, entrarDemo,
  }), [estado, perfil, aviso, recuperando, iniciarSesion, cerrarSesion, preguntarSalida, recuperarContrasena, cambiarContrasena, entrarDemo])

  return (
    <AuthContext.Provider value={valor}>
      {children}
      {preguntando && (
        <ConfirmDialog type="normal" title="¿Cerrar sesión?"
          message="Para volver a entrar necesitas tu usuario y tu contraseña. Este equipo deja de recibir avisos."
          confirmLabel="Cerrar sesión" cancelLabel="Regresar"
          onConfirm={() => { setPreguntando(false); cerrarSesion() }}
          onCancel={() => setPreguntando(false)} />
      )}
    </AuthContext.Provider>
  )
}
