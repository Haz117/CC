import { useState, useEffect, useMemo } from 'react'
import { Users, UserCheck, Search, Eye, Mail, Building2, Link2, Unlink, UserX, ChevronRight, Plus, LockOpen, Clock, Store, Truck, Warehouse, Calculator, Pencil, UserMinus } from 'lucide-react'
import { SkeletonTableRows } from '../components/Skeleton'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import SearchInput from '../components/SearchInput'
import PageHeader from '../components/PageHeader'
import Segmentado from '../components/Segmentado'
import FilaDesglose from '../components/FilaDesglose'
import TituloTarjeta from '../components/TituloTarjeta'
import KpiBar from '../components/KpiBar'
import Pagination from '../components/Pagination'
import VerMas from '../components/VerMas'
import { usePorPartes } from '../hooks/usePorPartes'
import Modal from '../components/Modal'
import ModalFooter from '../components/ModalFooter'
import EmptyState from '../components/EmptyState'
import FormField from '../components/FormField'
import AvisoError from '../components/AvisoError'
import SelectorSucursal from '../components/SelectorSucursal'
import ElegirUno from '../components/ElegirUno'
import { useAuth } from '../auth/contexto'
import toast from '../utils/toast'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useDebounce } from '../hooks/useDebounce'
import { hojaValida } from '../lib/calculos'
import { usePersistedState } from '../hooks/usePersistedState'
import { useConsulta } from '../hooks/useConsulta'
import { useSucursales } from '../hooks/useSucursales'
import { ROLES, etiquetaRol } from '../lib/navegacion'
import { listarUsuarios, crearPersona, crearCuenta, cambiarPuesto, listarBloqueos, darAcceso, noDejarEntrar, CambioDeOtro } from '../api/organizacion'
import { iniciales, plural, sinAcentos, contiene, fechaHora } from '../utils/fmt'
import { esCorreo, problemaDeContrasena } from '../utils/validar'
import { useEstadoSesion } from '../hooks/useEstadoSesion'

const PER_PAGE = 8

const roleColor = { ADMINISTRADOR: 'purple', SUPERVISOR: 'blue', CAJERO: 'teal' }
const avatarBg = {
  ADMINISTRADOR: { bg: 'rgba(29,90,158,.12)', color: '#1D5A9E' },
  SUPERVISOR:    { bg: '#FFF1E5',              color: '#B45309' },
  CAJERO:        { bg: 'rgba(21,128,61,.1)',   color: '#146C34' },
}
const PLURAL_ROL = {
  ADMINISTRADOR: ['administrador', 'administradores'],
  SUPERVISOR:    ['supervisor', 'supervisores'],
  CAJERO:        ['cajero', 'cajeros'],
}
const avatarDe = (u) => (u.activo ? avatarBg[u.rol] ?? avatarBg.CAJERO : { bg: 'rgba(180,35,24,.12)', color: '#B42318' })

/* ── Cuenta para entrar: la del teléfono del camión (si es de una ruta) o la del panel web ── */
function DarAcceso({ usuario, esRuta, onClose, onListo }) {
  const [correo,     setCorreo]     = useState('')
  const [contrasena, setContrasena] = useState('')
  const [errores,    setErrores]    = useState({})
  const [guardando,  setGuardando]  = useState(false)
  const destino = esRuta ? 'la app del camión' : 'el panel web'

  const guardar = async () => {
    const limpio = correo.trim().toLowerCase()
    const e = {}
    if (!esCorreo(limpio)) e.correo = 'Escribe un correo válido.'
    const problema = problemaDeContrasena(contrasena, limpio.split('@')[0], 8)
    if (problema) e.contrasena = problema
    setErrores(e)
    if (Object.keys(e).length) return
    setGuardando(true)
    try {
      await crearCuenta(usuario.id, limpio, contrasena)
      toast.success('Cuenta lista', `${usuario.nombre} ya puede entrar a ${destino} con ${limpio}`)
      onListo()
    } catch (err) {
      setErrores({ general: err.message })
      setGuardando(false)
    }
  }
  const alEnter = e => { if (e.key === 'Enter') { e.preventDefault(); guardar() } }

  return (
    <Modal title={esRuta ? 'Cuenta del teléfono del camión' : 'Cuenta para entrar al panel web'} subtitle={usuario.nombre} maxWidth="lg" onClose={onClose}>
      <div className="p-6 space-y-4">
        <p className="text-sm" style={{ color: '#59636F' }}>
          {esRuta
            ? <>Con este correo y contraseña se entra a la app en el teléfono de esta ruta. Los choferes se agregan en <strong>Choferes</strong> con su PIN.</>
            : <>Con este correo y contraseña {usuario.nombre.split(' ')[0]} entra a esta página. Si ya tenía una cuenta, se le cambia la contraseña.</>}
        </p>
        {errores.general && <p className="text-sm" role="alert" style={{ color: '#B42318' }}>{errores.general}</p>}
        <FormField label="Correo" required error={errores.correo}>
          <input type="email" autoFocus placeholder="correo@ejemplo.com" value={correo}
            onChange={e => { setCorreo(e.target.value); setErrores({}) }} onKeyDown={alEnter}
            className={`input-field ${errores.correo ? 'input-field-error' : ''}`} />
        </FormField>
        <FormField label="Contraseña" required error={errores.contrasena}>
          <input type="password" autoComplete="new-password" placeholder="Al menos 8 caracteres" value={contrasena}
            onChange={e => { setContrasena(e.target.value); setErrores({}) }} onKeyDown={alEnter}
            className={`input-field ${errores.contrasena ? 'input-field-error' : ''}`} />
        </FormField>
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Creando…' : 'Crear cuenta'} />
    </Modal>
  )
}

// Solo el administrador entra a esta página, y cada camión a la app del teléfono: a los demás les basta la caja.
const usaCuenta = (u) => u.rol === 'ADMINISTRADOR' || u.esRuta

// mlopez a partir de «María López Ruiz», como en la caja; si ya existe, mlopez2.
const sugerirUsuario = (nombre, usuarios = []) => {
  const partes = sinAcentos(nombre.trim().toLowerCase()).replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean)
  if (!partes.length) return ''
  const base = (partes[1] ? partes[0][0] + partes[1] : partes[0]).slice(0, 28)
  const ocupados = new Set(usuarios.map(u => u.usuario?.toLowerCase()))
  let propuesta = base
  for (let n = 2; ocupados.has(propuesta); n++) propuesta = base + n
  return propuesta
}

/* ── Qué hace y dónde trabaja: se ve todo a la vez, sin listas que abrir. Lo usan el alta y el cambio ── */
const PUESTOS = [
  { valor: 'CAJERO',        texto: 'Cajero',        detalle: 'Vende y cobra',                      icono: Calculator },
  { valor: 'SUPERVISOR',    texto: 'Supervisor',    detalle: 'Autoriza, hace cortes y recibe',     icono: UserCheck },
  { valor: 'ADMINISTRADOR', texto: 'Administrador', detalle: 'Controla todo desde el almacén',     icono: Warehouse },
]

// `conAlmacen`: la persona ya está en el almacén sin ser administrador (así quedan los choferes) y puede seguir ahí
function PuestoYLugar({ sucursales, rol, sucursalId, onRol, onSucursal, error, conAlmacen = false }) {
  const lugares = sucursales.filter(s => (s.es_almacen ? conAlmacen : s.activo !== false || String(s.id) === sucursalId))
    .sort((a, b) => Boolean(b.es_almacen) - Boolean(a.es_almacen) || (a.tipo === 'RUTA') - (b.tipo === 'RUTA'))
  const lugar = lugares.find(s => String(s.id) === sucursalId)
  const esRuta = lugar?.tipo === 'RUTA'
  return (
    <>
      <ElegirUno titulo="¿Qué va a hacer?" opciones={PUESTOS} value={rol} onChange={onRol} />
      {rol === 'ADMINISTRADOR' ? (
        <p className="nota-lugar"><Warehouse className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> Trabaja en el almacén central y ve todas las sucursales. No hay que elegir una.</p>
      ) : lugares.length === 0 ? (
        <p className="nota-lugar"><Store className="w-4 h-4 flex-shrink-0" aria-hidden="true" /> Todavía no hay sucursales. Crea la primera en la caja del almacén, en «Sucursales», y luego regresa aquí.</p>
      ) : (
        <ElegirUno titulo="¿Dónde trabaja?" value={sucursalId} onChange={onSucursal} error={error}
          opciones={lugares.map(s => ({ valor: String(s.id), texto: s.nombre, icono: s.es_almacen ? Warehouse : s.tipo === 'RUTA' ? Truck : Store }))}
          ayuda={lugar?.es_almacen ? 'Los choferes van aquí. Su ruta y su PIN se cambian en «Choferes».' : esRuta ? 'Es una ruta: será la cuenta del teléfono del camión. Al guardar te pedimos su correo y contraseña.'
            : 'Vende con lo que hay en esa sucursal. Si te equivocas, se puede cambiar después.'} />
      )}
    </>
  )
}

// Con una sola tienda no hay nada que elegir
const unicaTienda = (sucursales) => {
  const tiendas = sucursales.filter(s => !s.es_almacen && s.activo !== false)
  return tiendas.length === 1 ? String(tiendas[0].id) : ''
}

/* ── Alta de una persona (las mismas reglas que la caja de escritorio) ── */
function NuevoUsuario({ sucursales, usuarios, sucursalInicial, onClose, onCreado, onFallo }) {
  const inicial = sucursales.some(s => String(s.id) === sucursalInicial && !s.es_almacen && s.activo !== false) ? sucursalInicial : unicaTienda(sucursales)
  const [form, setForm] = useState({ nombre: '', usuario: '', contrasena: '', rol: 'CAJERO', sucursalId: inicial })
  const [sugerido,  setSugerido]  = useState(true)
  const [errores,   setErrores]   = useState({})
  const [guardando, setGuardando] = useState(false)
  const [ver,       setVer]       = useState(false)
  const cambiar = (campo) => (valor) => { setForm(f => ({ ...f, [campo]: valor })); setErrores({}) }
  const esAdmin = form.rol === 'ADMINISTRADOR'
  const minimo = 8 // la nube pide lo mismo para todos
  const lugar = sucursales.find(s => String(s.id) === form.sucursalId)

  const guardar = async () => {
    const e = {}
    if (!form.nombre.trim()) e.nombre = 'Escribe el nombre completo.'
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(form.usuario.trim())) e.usuario = 'De 3 a 30 letras o números, sin espacios.'
    const problema = problemaDeContrasena(form.contrasena.trim(), form.usuario.trim(), minimo)
    if (problema) e.contrasena = problema
    if (!esAdmin && !form.sucursalId) e.sucursalId = 'Toca la sucursal donde va a trabajar.'
    setErrores(e)
    if (Object.keys(e).length) return
    setGuardando(true)
    try {
      const nombre = form.nombre.trim()
      const creado = await crearPersona({ ...form, nombre, usuario: form.usuario.trim(), contrasena: form.contrasena.trim(), sucursalId: esAdmin ? null : form.sucursalId })
      toast.success('Usuario creado', `${nombre} ya puede entrar a las cajas${esAdmin ? '' : ` de ${lugar?.nombre}`} con «${form.usuario.trim()}»`)
      onCreado({ id: creado.id, nombre, rol: form.rol, esRuta: !esAdmin && lugar?.tipo === 'RUTA' })
    } catch (err) {
      onFallo()   // la lista de atrás enseña cómo quedó de verdad
      setErrores({ general: err.message })
      setGuardando(false)
    }
  }

  return (
    <Modal title="Nuevo usuario" subtitle="Entra a las cajas con su usuario y contraseña" maxWidth="lg" onClose={onClose}>
      <div className="p-6 space-y-5">
        {errores.general && <p className="text-sm" role="alert" style={{ color: '#B42318' }}>{errores.general}</p>}
        <FormField label="Nombre completo" error={errores.nombre}>
          <input autoFocus value={form.nombre} placeholder="Ej. María López Ruiz"
            onChange={e => { const v = e.target.value; setForm(f => ({ ...f, nombre: v, usuario: sugerido ? sugerirUsuario(v, usuarios) : f.usuario })); setErrores({}) }}
            className={`input-field ${errores.nombre ? 'input-field-error' : ''}`} />
        </FormField>
        <PuestoYLugar sucursales={sucursales} rol={form.rol} sucursalId={form.sucursalId}
          onRol={cambiar('rol')} onSucursal={cambiar('sucursalId')} error={errores.sucursalId} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Usuario para entrar" error={errores.usuario}>
            <input value={form.usuario} placeholder="Se llena solo con el nombre" autoCapitalize="none" autoComplete="off"
              onChange={e => { setSugerido(!e.target.value); cambiar('usuario')(e.target.value) }}
              className={`input-field ${errores.usuario ? 'input-field-error' : ''}`} />
          </FormField>
          <div>
            <FormField label="Contraseña" error={errores.contrasena}>
              <input type={ver ? 'text' : 'password'} autoComplete="new-password" autoCapitalize="none" value={form.contrasena} placeholder={`Al menos ${minimo} letras o números`}
                onChange={e => cambiar('contrasena')(e.target.value)}
                className={`input-field ${errores.contrasena ? 'input-field-error' : ''}`} />
            </FormField>
            <label className="flex items-center gap-2 text-xs mt-1 min-h-[32px]" style={{ color: '#59636F' }}>
              <input type="checkbox" checked={ver} onChange={e => setVer(e.target.checked)} /> Ver la contraseña
            </label>
          </div>
        </div>
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Creando…' : 'Crear usuario'} />
    </Modal>
  )
}

/* ── Corregir el puesto o la sucursal de alguien que ya existe ── */
function CambiarLugar({ usuario, sucursales, soyYo, onClose, onListo, onCambioDeOtro }) {
  const [rol, setRol] = useState(usuario.rol)
  const suya = sucursales.find(s => s.id === usuario.sucursal_id)
  const enAlmacen = Boolean(suya?.es_almacen) && usuario.rol !== 'ADMINISTRADOR'
  const [sucursalId, setSucursalId] = useState(() => {
    return suya && (!suya.es_almacen || enAlmacen) ? String(suya.id) : unicaTienda(sucursales)
  })
  const [errores, setErrores] = useState({})
  const [guardando, setGuardando] = useState(false)

  const guardar = async () => {
    if (rol !== 'ADMINISTRADOR' && !sucursalId) { setErrores({ sucursalId: 'Toca la sucursal donde va a trabajar.' }); return }
    if (soyYo && rol !== 'ADMINISTRADOR') { setErrores({ general: 'No puedes quitarte a ti el puesto de administrador.' }); return }
    const destino = rol === 'ADMINISTRADOR' ? sucursales.find(s => s.es_almacen) : sucursales.find(s => String(s.id) === sucursalId)
    if (!destino) { setErrores({ general: 'No se encontró el almacén central. Actualiza la página e intenta de nuevo.' }); return }
    if (rol === usuario.rol && destino.id === usuario.sucursal_id) { onClose(); return }
    setGuardando(true)
    try {
      await cambiarPuesto(usuario.id, { rol, sucursalId: destino.id, antes: { rol: usuario.rol, sucursalId: usuario.sucursal_id } })
      toast.success('Cambio guardado', `${usuario.nombre}: ${etiquetaRol(rol).toLowerCase()} en ${destino.nombre}`)
      onListo()
    } catch (err) {
      if (err instanceof CambioDeOtro) {
        const donde = sucursales.find(s => s.id === err.ahora.sucursal_id)?.nombre
        toast.warning('No se guardó tu cambio', `Alguien más acaba de cambiar a ${usuario.nombre}: ahora es ${etiquetaRol(err.ahora.rol).toLowerCase()}${donde ? ` en ${donde}` : ''}. Revísalo y vuelve a intentar.`)
        onCambioDeOtro()
        return
      }
      setErrores({ general: err.message })
      setGuardando(false)
    }
  }

  return (
    <Modal title="Cambiar puesto o sucursal" subtitle={usuario.nombre} maxWidth="lg" onClose={onClose}>
      <div className="p-6 space-y-5">
        {errores.general && <p className="text-sm" role="alert" style={{ color: '#B42318' }}>{errores.general}</p>}
        <PuestoYLugar sucursales={sucursales} rol={rol} sucursalId={sucursalId} conAlmacen={enAlmacen}
          onRol={v => { setRol(v); setErrores({}) }} onSucursal={v => { setSucursalId(v); setErrores({}) }} error={errores.sucursalId} />
        {rol === 'ADMINISTRADOR' && usuario.rol !== 'ADMINISTRADOR' && (
          <p className="text-xs" style={{ color: '#8A5100' }}>Un administrador abre todo: si su contraseña de la caja tiene menos de 8 letras o números, cámbiala en la caja del almacén, en «Usuarios».</p>
        )}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Guardando…' : 'Guardar'} />
    </Modal>
  )
}

function NoDejarEntrar({ bloqueo, nombre, resuelto, onClose, onListo }) {
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  const [error, setError] = useState('')
  const guardar = async () => {
    setGuardando(true)
    try {
      await noDejarEntrar(bloqueo, motivo)
      toast.success('Listo', `${nombre} no entra hoy.`)
      onListo()
    } catch (e) {
      setError(e.message)
      setGuardando(false)
    }
  }
  return (
    <Modal title="No dejar entrar" subtitle={nombre} maxWidth="md" onClose={onClose}>
      <div className="p-6 space-y-4">
        <p className="text-sm" style={{ color: '#59636F' }}>Hoy no podrá entrar. Mañana entra a su hora, sin pedirte permiso.</p>
        <label className="block text-sm font-semibold" style={{ color: '#20242A' }}>
          ¿Por qué? (opcional)
          <input className="input-field mt-1" value={motivo} maxLength={200} onChange={e => setMotivo(e.target.value)}
            placeholder="Ej. Hoy ya hay quien cubra el turno" />
        </label>
        <p className="text-xs" style={{ color: '#59636F' }}>Lo va a leer cuando intente entrar.</p>
        {(error || (resuelto && !guardando)) && <p className="text-sm" role="alert" style={{ color: '#B42318' }}>{error || 'Alguien más ya decidió sobre este acceso. Cierra esta ventana.'}</p>}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando || resuelto} confirmLabel={guardando ? 'Guardando…' : 'No dejar entrar'} />
    </Modal>
  )
}

/* ── Alguien quiso entrar a una caja fuera de su horario: el administrador decide ──── */
function AccesosBloqueados({ usuarios, nombreSucursal }) {
  const bloqueos = useConsulta(listarBloqueos, [], { enVivo: ['bloqueos_acceso'] })
  const [dando, setDando] = useState(null)
  const [negando, setNegando] = useState(null)
  const lista = bloqueos.datos ?? []
  const vistos = usePorPartes(lista, 5)
  const persona = (id) => usuarios.find(u => u.id === id)
  const dar = async (b) => {
    setDando(b.id)
    try {
      await darAcceso(b)
      toast.success('Acceso dado', `${persona(b.usuario_id)?.nombre_completo ?? 'La persona'} ya puede entrar una vez: que vuelva a intentarlo.`)
    } catch (e) {
      toast.error('No se dio el acceso', e.message)
    } finally {
      setDando(null)
      bloqueos.recargar()   // también si falló: que la lista diga cómo quedó
    }
  }
  // Fuera de la tarjeta: si otra persona ya lo resolvió, la ventana no desaparece con el motivo a medio escribir
  const ventana = negando && (
    <NoDejarEntrar bloqueo={negando} nombre={persona(negando.usuario_id)?.nombre_completo ?? 'La persona'}
      resuelto={bloqueos.datos !== undefined && !lista.some(b => b.id === negando.id)}
      onClose={() => { setNegando(null); bloqueos.recargar() }} onListo={() => { setNegando(null); bloqueos.recargar() }} />
  )
  if (lista.length === 0) return ventana
  return (
    <div className="card overflow-hidden" style={{ borderColor: '#F2C7A1' }}>
      <div className="section-head">
        <div className="flex items-center gap-2 flex-wrap">
          <Clock className="w-4 h-4 flex-shrink-0" style={{ color: '#B45309' }} aria-hidden="true" />
          <span className="section-head-text"><strong>Intentaron entrar fuera de su horario</strong></span>
          <span style={{ fontSize: '.75rem', color: '#59636F' }}>La caja no los dejó entrar. Si está bien que trabajen, dales acceso: sirve una sola vez.</span>
        </div>
      </div>
      <ul className="divide-y" style={{ borderColor: '#EEF0F3' }}>
        {vistos.visibles.map(b => {
          const u = persona(b.usuario_id)
          return (
            <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3 flex-wrap">
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{u?.nombre_completo ?? 'Empleado'}</p>
                <p className="text-xs" style={{ color: '#59636F' }}>
                  {fechaHora(b.fecha)}{u?.sucursal_id ? ` · ${nombreSucursal(u.sucursal_id)}` : ''}{b.detalle ? ` · ${b.detalle}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
              <button type="button" className="btn-secondary" onClick={() => setNegando(b)} disabled={dando === b.id}
                aria-label={`No dejar entrar hoy a ${u?.nombre_completo ?? 'este empleado'}`}>
                <UserMinus className="w-4 h-4" /> No dejar entrar
              </button>
              <button type="button" className="btn-primary" onClick={() => dar(b)} disabled={dando === b.id}
                aria-label={`Dejar entrar una vez a ${u?.nombre_completo ?? 'este empleado'}`}>
                <LockOpen className="w-4 h-4" /> {dando === b.id ? 'Dejando entrar…' : 'Dejarlo entrar'}
              </button>
              </div>
            </li>
          )
        })}
        {vistos.pieza.faltan > 0 && <li className="px-5 py-1"><VerMas {...vistos.pieza} /></li>}
      </ul>
      {ventana}
    </div>
  )
}

export default function Usuarios() {
  const { sucursales, nombreCorto, nombreSucursal } = useSucursales()
  const { perfil } = useAuth()

  const [search, setSearch]             = usePersistedState('usuarios-search', '')
  const debouncedSearch = useDebounce(search)
  const [filterRol, setFilterRol]       = useState('Todos')
  const [sucursalId, setSucursalId]     = useEstadoSesion('usuarios:sucursal', '')
  const [hoja, setPage]                 = useState(1)
  const [selectedUser, setSelectedUser] = useState(null)
  const [porVincular, setPorVincular]   = useState(null)
  const [creando, setCreando]           = useState(false)
  const [cambiando, setCambiando]       = useState(null)

  const { datos, cargando, error, recargar } = useConsulta(listarUsuarios)

  const data = useMemo(() => (datos ?? []).map(u => ({
    ...u,
    nombre: u.nombre_completo ?? '—',
    sucursal: nombreCorto(u.sucursal_id),
    activo: u.activo !== false,
    vinculado: Boolean(u.auth_user_id),
    esRuta: sucursales.find(s => s.id === u.sucursal_id)?.tipo === 'RUTA',
  })), [datos, nombreCorto, sucursales])

  const filtered = useMemo(() => {
    const q = sinAcentos(debouncedSearch.trim())
    return data.filter(u =>
      (filterRol === 'Todos' || u.rol === filterRol) &&
      (!sucursalId || u.sucursal_id === sucursalId) &&
      (!q || contiene(u.nombre, q) || contiene(u.usuario, q))
    )
  }, [data, debouncedSearch, filterRol, sucursalId])
  const page = hojaValida(hoja, filtered.length, PER_PAGE)
  const paginated = useMemo(() => filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE), [filtered, page])

  const stats = useMemo(() => {
    const activos = data.filter(u => u.activo)
    const vinculados = activos.filter(u => u.vinculado).length
    const porRol = Object.fromEntries(ROLES.map(r => [r, data.filter(u => u.rol === r).length]))
    // Activos por sucursal, con cuántos hay de cada rol
    const porSucursal = new Map()
    for (const u of activos) {
      const s = porSucursal.get(u.sucursal_id) ?? { id: u.sucursal_id, total: 0, roles: {} }
      s.total++
      s.roles[u.rol] = (s.roles[u.rol] ?? 0) + 1
      porSucursal.set(u.sucursal_id, s)
    }
    return {
      activos: activos.length, inactivos: data.length - activos.length,
      vinculados, sinVincular: activos.length - vinculados, porRol,
      conCuenta: activos.filter(u => u.vinculado),
      porSucursal: [...porSucursal.values()].sort((a, b) => b.total - a.total),
    }
  }, [data])

  useEffect(() => { setPage(1) }, [debouncedSearch, filterRol, sucursalId])
  useEscapeKey(() => { setSelectedUser(null); setPorVincular(null); setCreando(false); setCambiando(null) })

  const abrirVincular = (u) => { setSelectedUser(null); setPorVincular(u) }
  const sucursalesVistas = usePorPartes(stats.porSucursal)
  const maxSucursal = Math.max(1, ...stats.porSucursal.map(s => s.total))
  const rolesDe = (s) => ROLES.filter(r => s.roles[r]).map(r => plural(s.roles[r], ...(PLURAL_ROL[r] ?? [etiquetaRol(r).toLowerCase()]))).join(' · ')

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const sinDatos = datos === undefined
  const estadoKpi = cargando ? 'cargando' : sinDatos ? 'error' : null

  return (
    <div className="space-y-6">

      <PageHeader breadcrumb="Usuarios" title="Usuarios">
        <button className="btn-primary" onClick={() => setCreando(true)} disabled={datos === undefined}>
          <Plus className="w-4 h-4" /> Nuevo usuario
        </button>
      </PageHeader>

      <KpiBar estado={estadoKpi} items={[
        { icon: Users, label: 'Total usuarios', value: data.length,       sub: `en ${plural(new Set(data.map(u => u.sucursal_id)).size, 'sucursal', 'sucursales')}` },
        { icon: UserCheck, label: 'Activos', value: stats.activos,                                 sub: 'pueden operar' },
        { icon: Link2, label: 'Entran a esta página', value: stats.vinculados,                              sub: `de ${stats.activos} activos` },
        { icon: Unlink, label: 'Solo en la caja', value: stats.sinVincular,                           sub: 'no necesitan cuenta aquí' },
        { icon: UserX, label: 'Inactivos', value: stats.inactivos,   alert: stats.inactivos > 0, sub: 'dados de baja' },
      ]} />

      <AvisoError error={error} onReintentar={recargar} />

      <AccesosBloqueados usuarios={data} nombreSucursal={nombreSucursal} />

      {/* ══ Resumen visual ════════════════════════════════════════ */}
      {!sinDatos && <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Por sucursal y no por rol: los totales por rol ya están en el filtro de la tabla */}
        <div className="card p-5 flex flex-col gap-3.5 lg:col-span-3">
          <TituloTarjeta icon={Building2} titulo="Activos por sucursal" className="mb-0.5">{plural(stats.activos, 'usuario')}</TituloTarjeta>
          {sucursalesVistas.visibles.map(s => (
            <FilaDesglose key={s.id ?? 'sin'} etiqueta={nombreCorto(s.id)} cuenta={rolesDe(s)} derecha={s.total} pct={Math.round(s.total / maxSucursal * 100)} color="#B45309" />
          ))}
          <VerMas {...sucursalesVistas.pieza} />
          {stats.porSucursal.length === 0 && <p className="text-xs" style={{ color: '#59636F' }}>No hay usuarios activos.</p>}
        </div>

        <div className="card p-5 flex flex-col gap-3.5 lg:col-span-2">
          <TituloTarjeta icon={Link2} titulo="Cuenta para esta página" className="mb-0.5" />
          {[
            { label: 'Con cuenta', count: stats.vinculados,  color: '#146C34' },
            { label: 'Sin cuenta',   count: stats.sinVincular, color: '#6B7480' },
          ].map(s => {
            const pct = stats.activos ? Math.round(s.count / stats.activos * 100) : 0
            return <FilaDesglose key={s.label} etiqueta={s.label} cuenta={plural(s.count, 'usuario')} derecha={`${pct}%`} pct={pct} color={s.color} />
          })}
          {/* Quién tiene cuenta para entrar a la web: lo que un administrador revisa de vez en cuando */}
          {stats.conCuenta.length > 0 && (
            <div className="mt-1 pt-3" style={{ borderTop: '1px solid #E6DED6' }}>
              <p className="text-xs font-semibold mb-1.5" style={{ color: '#59636F' }}>Quiénes tienen cuenta</p>
              <ul className="lista-cajeros">
                {stats.conCuenta.slice(0, 5).map(u => (
                  <li key={u.id} style={{ padding: '6px 0' }}>
                    <span className="text-[0.8125rem] font-medium truncate" style={{ color: '#20242A' }}>{u.nombre}</span>
                    <span className="text-xs flex-shrink-0" style={{ color: '#59636F' }}>{etiquetaRol(u.rol)} · {u.sucursal}</span>
                  </li>
                ))}
              </ul>
              {stats.conCuenta.length > 5 && <p className="text-xs mt-1" style={{ color: '#59636F' }}>Y {stats.conCuenta.length - 5} más en la tabla.</p>}
            </div>
          )}
        </div>
      </div>}

      {cargando ? <SkeletonTableRows rows={6} /> : <>
      {/* Table */}
      <div className="card overflow-hidden">
        <div className="data-toolbar">
          <div className="data-toolbar-row">
            <div style={{ flex: 1, minWidth: 200 }}>
              <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nombre o usuario…" resultCount={filtered.length} />
            </div>
            <Segmentado
              opciones={['Todos', ...ROLES].map(r => ({ valor: r, texto: r === 'Todos' ? 'Todos' : etiquetaRol(r), cuenta: r === 'Todos' ? data.length : stats.porRol[r] }))}
              value={filterRol}
              onChange={setFilterRol}
              etiqueta="Rol"
            />
            <SelectorSucursal value={sucursalId} onChange={setSucursalId} sucursales={sucursales} />
          </div>
        </div>
        <div className="section-head">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
            <span className="section-head-text"><strong>Usuarios del sistema</strong></span>
            <span style={{ fontSize: '.7rem', color: '#59636F' }}>{filtered.length} usuario{filtered.length !== 1 ? 's' : ''}</span>
            {stats.inactivos > 0 && <span className="badge" style={{ background: 'rgba(180,35,24,.1)', color: '#B42318' }}>{stats.inactivos} inactivo{stats.inactivos !== 1 ? 's' : ''}</span>}
          </div>
          <span className="hidden md:inline text-xs" style={{ color: '#59636F' }}>Para dar de baja a alguien, usa la caja del almacén</span>
        </div>
        {/* Móvil: una tarjeta compacta por persona; al tocarla se abre su perfil */}
        <ul className="sm:hidden lista-movil">
          {paginated.map(u => {
            const av = avatarDe(u)
            return (
              <li key={u.id}>
                <button type="button" onClick={() => setSelectedUser(u)} className="lista-movil-fila" aria-label={`Ver a ${u.nombre}`}
                  style={u.activo ? {} : { background: 'rgba(180,35,24,.04)', borderLeft: '3px solid rgba(180,35,24,.35)' }}>
                  <span className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: av.bg, color: av.color }}>
                      {u.activo ? iniciales(u.nombre) : <UserX className="w-3.5 h-3.5" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold truncate" style={{ color: u.activo ? '#20242A' : '#B42318' }}>{u.nombre}</span>
                      <span className="block text-xs truncate" style={{ color: '#59636F' }}>{u.sucursal} · {u.usuario ?? 'Sin usuario'}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#CFC5BB' }} />
                  </span>
                  <span className="flex items-center gap-2 flex-wrap mt-2 pl-12">
                    <span className="text-xs" style={{ color: '#59636F' }}>{etiquetaRol(u.rol)} · {u.vinculado ? 'con cuenta para esta página' : 'solo en la caja'}</span>
                    {!u.activo && <Badge label="Inactivo" color="red" />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de usuarios">
          <table className="table-modern">
            <thead>
              <tr>
                <th>Usuario</th>
                <th>Rol</th>
                <th className="hidden md:table-cell">Sucursal</th>
                <th>Cuenta</th>
                <th className="hidden lg:table-cell">Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(u => {
                const av = avatarDe(u)
                return (
                  <tr key={u.id} style={u.activo ? {} : { background: 'rgba(180,35,24,.04)', borderLeft: '3px solid rgba(180,35,24,.35)' }}>
                    <td>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: av.bg, color: av.color }}>
                          {u.activo ? iniciales(u.nombre) : <UserX className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold wrap-break-word" style={{ color: u.activo ? '#20242A' : '#B42318' }}>{u.nombre}</p>
                          <p className="text-xs truncate" style={{ color: '#59636F' }}>{u.usuario ?? 'Sin usuario'}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="text-sm" style={{ color: '#20242A' }}>{etiquetaRol(u.rol)}</span></td>
                    <td className="hidden md:table-cell"><span className="text-sm" style={{ color: '#59636F' }}>{u.sucursal}</span></td>
                    <td>
                      {u.vinculado
                        ? <span className="inline-flex items-center gap-1.5 text-sm whitespace-nowrap" style={{ color: '#20242A' }}><Link2 className="w-3.5 h-3.5 shrink-0" style={{ color: '#146C34' }} aria-hidden="true" />Con cuenta</span>
                        : <span className="text-sm whitespace-nowrap" style={{ color: '#59636F' }}>Sin cuenta</span>}
                    </td>
                    <td className="hidden lg:table-cell"><Estado label={u.activo ? 'Activo' : 'Inactivo'} color="red" normal={u.activo} /></td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button className="action-btn" title="Ver" aria-label={`Ver a ${u.nombre}`} onClick={() => setSelectedUser(u)}><Eye className="w-4 h-4" /></button>
                        {u.activo && <button className="action-btn" title="Cambiar puesto o sucursal" aria-label={`Cambiar puesto o sucursal de ${u.nombre}`} onClick={() => setCambiando(u)}><Pencil className="w-4 h-4" /></button>}
                        {u.activo && !u.vinculado && usaCuenta(u) && (
                          <button className="action-btn" title="Crear su cuenta" aria-label={`Crear la cuenta de ${u.nombre}`} onClick={() => abrirVincular(u)}>
                            <Link2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        {/* Sin usuarios en la base: no hay filtro que limpiar */}
        {sinDatos && !cargando && (
          <EmptyState error icon={Users} title="No se pudieron cargar los usuarios" />
        )}
        {data.length === 0 && !sinDatos && (
          <EmptyState icon={Users} title="Sin usuarios" subtitle="Se dan de alta en la caja del almacén." />
        )}
        {data.length > 0 && filtered.length === 0 && (
          <EmptyState icon={Search} title="Sin resultados">
            <button onClick={() => { setSearch(''); setFilterRol('Todos'); setSucursalId('') }} className="btn-soft-blue mt-3 px-4 py-2 text-xs font-semibold rounded-xl">
              Limpiar filtros
            </button>
          </EmptyState>
        )}
        <Pagination total={filtered.length} page={page} perPage={PER_PAGE} onChange={setPage} />
      </div>
      </>}

      {/* Modal perfil de usuario */}
      {selectedUser && (() => {
        const u = selectedUser
        const av = avatarDe(u)
        return (
          <Modal title="Perfil de usuario" onClose={() => setSelectedUser(null)}>
            <div className="px-6 pt-6 pb-5 flex items-center gap-4" style={{ borderBottom: '1px solid #E6DED6' }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold flex-shrink-0" style={{ background: av.bg, color: av.color }}>
                {u.activo ? iniciales(u.nombre) : <UserX className="w-6 h-6" />}
              </div>
              <div>
                <p className="text-lg font-bold leading-tight" style={{ color: '#20242A' }}>{u.nombre}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge label={etiquetaRol(u.rol)} color={roleColor[u.rol] ?? 'gray'} />
                  {!u.activo && <Badge label="Inactivo" color="red" />}
                </div>
              </div>
            </div>

            <div className="px-6 py-5 grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F6F2EE' }}>
                <Building2 className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} />
                <div>
                  <p className="text-xs font-semibold" style={{ color: '#59636F' }}>Sucursal</p>
                  <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{nombreSucursal(u.sucursal_id)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F6F2EE' }}>
                {u.vinculado ? <Mail className="w-4 h-4 flex-shrink-0" style={{ color: '#146C34' }} /> : <Unlink className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} />}
                <div className="min-w-0">
                  <p className="text-xs font-semibold" style={{ color: '#59636F' }}>Cuenta para esta página</p>
                  <p className="text-sm font-semibold truncate" style={{ color: '#20242A' }}>
                    {u.vinculado ? 'Tiene cuenta' : 'Solo entra en la caja'}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6 flex flex-wrap gap-2">
              {u.activo && <button className="btn-secondary flex-1 flex items-center justify-center gap-2" onClick={() => { setSelectedUser(null); setCambiando(u) }}>
                <Pencil className="w-4 h-4" /> Cambiar puesto o sucursal
              </button>}
              {u.activo && !u.vinculado && usaCuenta(u) && (
                <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={() => abrirVincular(u)}>
                  <Link2 className="w-4 h-4" /> Crear su cuenta
                </button>
              )}
            </div>
          </Modal>
        )
      })()}

      {creando && (
        <NuevoUsuario
          sucursales={sucursales}
          onClose={() => setCreando(false)}
          usuarios={data}
          sucursalInicial={sucursalId}
          onCreado={(u) => { setCreando(false); recargar(); if (usaCuenta(u)) setPorVincular(u) }}
          onFallo={recargar}
        />
      )}
      {cambiando && (
        <CambiarLugar usuario={cambiando} sucursales={sucursales} soyYo={cambiando.id === perfil?.id}
          onClose={() => setCambiando(null)} onListo={() => { setCambiando(null); recargar() }}
          onCambioDeOtro={() => { setCambiando(null); recargar() }} />
      )}
      {porVincular && (
        <DarAcceso
          usuario={porVincular}
          esRuta={porVincular.esRuta ?? sucursales.find(s => s.id === porVincular.sucursal_id)?.tipo === 'RUTA'}
          onClose={() => setPorVincular(null)}
          onListo={() => { setPorVincular(null); recargar() }}
        />
      )}
    </div>
  )
}
