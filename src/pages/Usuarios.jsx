import { useState, useEffect, useMemo } from 'react'
import { Users, UserCheck, Search, Eye, Mail, Building2, Link2, Unlink, UserX, ChevronRight, Plus, LockOpen, Clock } from 'lucide-react'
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
import Modal from '../components/Modal'
import ModalFooter from '../components/ModalFooter'
import EmptyState from '../components/EmptyState'
import FormField from '../components/FormField'
import AvisoError from '../components/AvisoError'
import SelectorSucursal from '../components/SelectorSucursal'
import Selector from '../components/Selector'
import toast from '../utils/toast'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useDebounce } from '../hooks/useDebounce'
import { usePersistedState } from '../hooks/usePersistedState'
import { useConsulta } from '../hooks/useConsulta'
import { useSucursales } from '../hooks/useSucursales'
import { ROLES, etiquetaRol } from '../lib/navegacion'
import { listarUsuarios, crearPersona, crearCuenta, listarBloqueos, darAcceso } from '../api/organizacion'
import { iniciales, plural, sinAcentos, contiene, fechaHora } from '../utils/fmt'
import { esCorreo } from '../utils/validar'
import { useEstadoSesion } from '../hooks/useEstadoSesion'

const PER_PAGE = 8

const roleColor = { ADMINISTRADOR: 'purple', SUPERVISOR: 'blue', CAJERO: 'teal' }
const avatarBg = {
  ADMINISTRADOR: { bg: 'rgba(124,58,237,.12)', color: '#7c3aed' },
  SUPERVISOR:    { bg: '#FFF7ED',              color: '#C2410C' },
  CAJERO:        { bg: 'rgba(5,150,105,.1)',   color: '#047857' },
}
const PLURAL_ROL = {
  ADMINISTRADOR: ['administrador', 'administradores'],
  SUPERVISOR:    ['supervisor', 'supervisores'],
  CAJERO:        ['cajero', 'cajeros'],
}
const avatarDe = (u) => (u.activo ? avatarBg[u.rol] ?? avatarBg.CAJERO : { bg: 'rgba(201,122,109,.12)', color: '#8A4A42' })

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
    if (contrasena.length < 8) e.contrasena = 'Al menos 8 caracteres.'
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
        <p className="text-sm" style={{ color: '#627080' }}>
          {esRuta
            ? <>Con este correo y contraseña se entra a la app en el teléfono de esta ruta. Los choferes y encargados se agregan en <strong>Distribuidores</strong> con su PIN.</>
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

// mlopez a partir de «María López Ruiz», como en la caja.
const sugerirUsuario = (nombre) => {
  const partes = sinAcentos(nombre.trim().toLowerCase()).replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean)
  if (!partes.length) return ''
  return (partes[0][0] + (partes[1] ?? '')).slice(0, 30)
}

/* ── Alta de una persona (las mismas reglas que la caja de escritorio) ── */
function NuevoUsuario({ sucursales, onClose, onCreado }) {
  const [form, setForm] = useState({ nombre: '', usuario: '', contrasena: '', rol: 'CAJERO', sucursalId: '' })
  const [sugerido,  setSugerido]  = useState(true)
  const [errores,   setErrores]   = useState({})
  const [guardando, setGuardando] = useState(false)
  const cambiar = (campo) => (valor) => { setForm(f => ({ ...f, [campo]: valor })); setErrores({}) }
  const lugares = sucursales.filter(s => !s.es_almacen && s.activo !== false)
  const esRuta = lugares.find(s => String(s.id) === form.sucursalId)?.tipo === 'RUTA'

  const guardar = async () => {
    const e = {}
    if (!form.nombre.trim()) e.nombre = 'Escribe el nombre completo.'
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(form.usuario.trim())) e.usuario = 'De 3 a 30 letras o números, sin espacios.'
    if (form.contrasena.length < 6) e.contrasena = 'Al menos 6 caracteres.'
    if (form.rol !== 'ADMINISTRADOR' && !form.sucursalId) e.sucursalId = 'Elige la sucursal o la ruta.'
    setErrores(e)
    if (Object.keys(e).length) return
    setGuardando(true)
    try {
      const creado = await crearPersona({ ...form, nombre: form.nombre.trim(), usuario: form.usuario.trim(),
        sucursalId: form.rol === 'ADMINISTRADOR' ? null : form.sucursalId })
      toast.success('Usuario creado', `${form.nombre.trim()} ya puede entrar a las cajas con «${form.usuario.trim()}»`)
      onCreado({ id: creado.id, nombre: form.nombre.trim(), esRuta })
    } catch (err) {
      setErrores({ general: err.message })
      setGuardando(false)
    }
  }

  return (
    <Modal title="Nuevo usuario" subtitle="Entra a las cajas con su usuario y contraseña" maxWidth="lg" onClose={onClose}>
      <div className="p-6 space-y-4">
        {errores.general && <p className="text-sm" role="alert" style={{ color: '#B42318' }}>{errores.general}</p>}
        <FormField label="Nombre completo" required error={errores.nombre}>
          <input autoFocus value={form.nombre} placeholder="Ej. María López Ruiz"
            onChange={e => { const v = e.target.value; setForm(f => ({ ...f, nombre: v, usuario: sugerido ? sugerirUsuario(v) : f.usuario })); setErrores({}) }}
            className={`input-field ${errores.nombre ? 'input-field-error' : ''}`} />
        </FormField>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Usuario" required error={errores.usuario}>
            <input value={form.usuario} placeholder="Ej. mlopez"
              onChange={e => { setSugerido(!e.target.value); cambiar('usuario')(e.target.value) }}
              className={`input-field ${errores.usuario ? 'input-field-error' : ''}`} />
          </FormField>
          <FormField label="Contraseña de la caja" required error={errores.contrasena}>
            <input type="password" autoComplete="new-password" value={form.contrasena} placeholder="Al menos 6 caracteres"
              onChange={e => cambiar('contrasena')(e.target.value)}
              className={`input-field ${errores.contrasena ? 'input-field-error' : ''}`} />
          </FormField>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Rol" required>
            <Selector value={form.rol} onChange={cambiar('rol')} etiqueta="Rol"
              opciones={ROLES.map(r => ({ valor: r, texto: etiquetaRol(r) }))} />
          </FormField>
          {form.rol === 'ADMINISTRADOR'
            ? <FormField label="Sucursal"><p className="text-sm pt-2" style={{ color: '#627080' }}>Almacén central (administra todo).</p></FormField>
            : <FormField label="Sucursal o ruta" required error={errores.sucursalId}>
                <Selector value={form.sucursalId} onChange={cambiar('sucursalId')} etiqueta="Sucursal o ruta"
                  opciones={[{ valor: '', texto: 'Elige' }, ...lugares.map(s => ({ valor: String(s.id), texto: s.tipo === 'RUTA' ? `${s.nombre} (ruta)` : s.nombre }))]} />
              </FormField>}
        </div>
        {esRuta && (
          <p className="text-sm" style={{ color: '#627080' }}>
            Es una ruta: esta cuenta es la del <strong>teléfono del camión</strong>. Al guardar te pedimos su correo y contraseña para la app.
          </p>
        )}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Creando…' : 'Crear usuario'} />
    </Modal>
  )
}

/* ── Alguien quiso entrar a una caja fuera de su horario: el administrador decide ──── */
function AccesosBloqueados({ usuarios, nombreSucursal }) {
  const bloqueos = useConsulta(listarBloqueos, [], { enVivo: ['bloqueos_acceso'] })
  const [dando, setDando] = useState(null)
  const lista = bloqueos.datos ?? []
  if (lista.length === 0) return null
  const persona = (id) => usuarios.find(u => u.id === id)
  const dar = async (b) => {
    setDando(b.id)
    try {
      await darAcceso(b)
      toast.success('Acceso dado', `${persona(b.usuario_id)?.nombre_completo ?? 'La persona'} ya puede entrar una vez: que vuelva a intentarlo.`)
      bloqueos.recargar()
    } catch (e) {
      toast.error('No se pudo dar el acceso', e.message)
    } finally {
      setDando(null)
    }
  }
  return (
    <div className="card overflow-hidden" style={{ borderColor: '#F3C6A5' }}>
      <div className="section-head">
        <div className="flex items-center gap-2 flex-wrap">
          <Clock className="w-4 h-4 flex-shrink-0" style={{ color: '#C2410C' }} aria-hidden="true" />
          <span className="section-head-text"><strong>Intentaron entrar fuera de su horario</strong></span>
          <span style={{ fontSize: '.75rem', color: '#627080' }}>La caja no los dejó entrar. Si está bien que trabajen, dales acceso: sirve una sola vez.</span>
        </div>
      </div>
      <ul className="divide-y" style={{ borderColor: '#EEF0F3' }}>
        {lista.map(b => {
          const u = persona(b.usuario_id)
          return (
            <li key={b.id} className="flex items-center justify-between gap-3 px-5 py-3 flex-wrap">
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: '#263442' }}>{u?.nombre_completo ?? 'Empleado'}</p>
                <p className="text-xs" style={{ color: '#627080' }}>
                  {fechaHora(b.fecha)}{u?.sucursal_id ? ` · ${nombreSucursal(u.sucursal_id)}` : ''}{b.detalle ? ` · ${b.detalle}` : ''}
                </p>
              </div>
              <button type="button" className="btn-primary" onClick={() => dar(b)} disabled={dando === b.id}
                aria-label={`Dejar entrar una vez a ${u?.nombre_completo ?? 'este empleado'}`}>
                <LockOpen className="w-4 h-4" /> {dando === b.id ? 'Dejando entrar…' : 'Dejarlo entrar'}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export default function Usuarios() {
  const { sucursales, nombreCorto, nombreSucursal } = useSucursales()

  const [search, setSearch]             = usePersistedState('usuarios-search', '')
  const debouncedSearch = useDebounce(search)
  const [filterRol, setFilterRol]       = useState('Todos')
  const [sucursalId, setSucursalId]     = useEstadoSesion('usuarios:sucursal', '')
  const [page, setPage]                 = useState(1)
  const [selectedUser, setSelectedUser] = useState(null)
  const [porVincular, setPorVincular]   = useState(null)
  const [creando, setCreando]           = useState(false)

  const { datos, cargando, error, recargar } = useConsulta(listarUsuarios)

  const data = useMemo(() => (datos ?? []).map(u => ({
    ...u,
    nombre: u.nombre_completo ?? '—',
    sucursal: nombreCorto(u.sucursal_id),
    activo: u.activo !== false,
    vinculado: Boolean(u.auth_user_id),
  })), [datos, nombreCorto])

  const filtered = useMemo(() => {
    const q = sinAcentos(debouncedSearch.trim())
    return data.filter(u =>
      (filterRol === 'Todos' || u.rol === filterRol) &&
      (!sucursalId || u.sucursal_id === sucursalId) &&
      (!q || contiene(u.nombre, q) || contiene(u.usuario, q))
    )
  }, [data, debouncedSearch, filterRol, sucursalId])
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
  useEscapeKey(() => { setSelectedUser(null); setPorVincular(null); setCreando(false) })

  const abrirVincular = (u) => { setSelectedUser(null); setPorVincular(u) }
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
        { icon: Link2, label: 'Con acceso web', value: stats.vinculados,                              sub: `de ${stats.activos} activos` },
        { icon: Unlink, label: 'Sin cuenta web', value: stats.sinVincular,                           sub: 'solo entran en la caja' },
        { icon: UserX, label: 'Inactivos', value: stats.inactivos,   alert: stats.inactivos > 0, sub: 'dados de baja' },
      ]} />

      <AvisoError error={error} onReintentar={recargar} />

      <AccesosBloqueados usuarios={data} nombreSucursal={nombreSucursal} />

      {/* ══ Resumen visual ════════════════════════════════════════ */}
      {!sinDatos && <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Por sucursal y no por rol: los totales por rol ya están en el filtro de la tabla */}
        <div className="card p-5 flex flex-col gap-3.5 lg:col-span-3">
          <TituloTarjeta icon={Building2} titulo="Activos por sucursal" className="mb-0.5">{plural(stats.activos, 'usuario')}</TituloTarjeta>
          {stats.porSucursal.map(s => (
            <FilaDesglose key={s.id ?? 'sin'} etiqueta={nombreCorto(s.id)} cuenta={rolesDe(s)} derecha={s.total} pct={Math.round(s.total / maxSucursal * 100)} color="#C2410C" />
          ))}
          {stats.porSucursal.length === 0 && <p className="text-xs" style={{ color: '#627080' }}>No hay usuarios activos.</p>}
        </div>

        <div className="card p-5 flex flex-col gap-3.5 lg:col-span-2">
          <TituloTarjeta icon={Link2} titulo="Acceso a la app web" className="mb-0.5" />
          {[
            { label: 'Cuenta vinculada', count: stats.vinculados,  color: '#047857' },
            { label: 'Sin cuenta web',   count: stats.sinVincular, color: '#8FA1B2' },
          ].map(s => {
            const pct = stats.activos ? Math.round(s.count / stats.activos * 100) : 0
            return <FilaDesglose key={s.label} etiqueta={s.label} cuenta={plural(s.count, 'usuario')} derecha={`${pct}%`} pct={pct} color={s.color} />
          })}
          {/* Quién tiene cuenta para entrar a la web: lo que un administrador revisa de vez en cuando */}
          {stats.conCuenta.length > 0 && (
            <div className="mt-1 pt-3" style={{ borderTop: '1px solid #E8EBEF' }}>
              <p className="text-xs font-semibold mb-1.5" style={{ color: '#627080' }}>Con cuenta vinculada</p>
              <ul className="lista-cajeros">
                {stats.conCuenta.slice(0, 5).map(u => (
                  <li key={u.id} style={{ padding: '6px 0' }}>
                    <span className="text-[0.8125rem] font-medium truncate" style={{ color: '#263442' }}>{u.nombre}</span>
                    <span className="text-xs flex-shrink-0" style={{ color: '#627080' }}>{etiquetaRol(u.rol)} · {u.sucursal}</span>
                  </li>
                ))}
              </ul>
              {stats.conCuenta.length > 5 && <p className="text-xs mt-1" style={{ color: '#627080' }}>Y {stats.conCuenta.length - 5} más en la tabla.</p>}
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
            <Users className="w-4 h-4 flex-shrink-0" style={{ color: '#627080' }} aria-hidden="true" />
            <span className="section-head-text"><strong>Usuarios del sistema</strong></span>
            <span style={{ fontSize: '.7rem', color: '#627080' }}>{filtered.length} usuario{filtered.length !== 1 ? 's' : ''}</span>
            {stats.inactivos > 0 && <span className="badge" style={{ background: 'rgba(201,122,109,.1)', color: '#8A4A42' }}>{stats.inactivos} inactivo{stats.inactivos !== 1 ? 's' : ''}</span>}
          </div>
          <span className="hidden md:inline text-xs" style={{ color: '#627080' }}>Las altas y bajas se hacen desde la caja del almacén</span>
        </div>
        {/* Móvil: una tarjeta compacta por persona; al tocarla se abre su perfil */}
        <ul className="sm:hidden lista-movil">
          {paginated.map(u => {
            const av = avatarDe(u)
            return (
              <li key={u.id}>
                <button type="button" onClick={() => setSelectedUser(u)} className="lista-movil-fila" aria-label={`Ver a ${u.nombre}`}
                  style={u.activo ? {} : { background: 'rgba(201,122,109,.04)', borderLeft: '3px solid rgba(201,122,109,.35)' }}>
                  <span className="flex items-center gap-3">
                    <span className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: av.bg, color: av.color }}>
                      {u.activo ? iniciales(u.nombre) : <UserX className="w-3.5 h-3.5" />}
                    </span>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-semibold truncate" style={{ color: u.activo ? '#263442' : '#8A4A42' }}>{u.nombre}</span>
                      <span className="block text-xs truncate" style={{ color: '#627080' }}>{u.sucursal} · {u.usuario ?? (u.vinculado ? 'Cuenta vinculada' : 'Sin cuenta web')}</span>
                    </span>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#D4DDE6' }} />
                  </span>
                  <span className="flex items-center gap-2 flex-wrap mt-2 pl-12">
                    <span className="text-xs" style={{ color: '#627080' }}>{etiquetaRol(u.rol)} · {u.vinculado ? 'con cuenta web' : 'sin cuenta web'}</span>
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
                <th>Acceso web</th>
                <th className="hidden lg:table-cell">Estado</th>
                <th className="text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(u => {
                const av = avatarDe(u)
                return (
                  <tr key={u.id} style={u.activo ? {} : { background: 'rgba(201,122,109,.04)', borderLeft: '3px solid rgba(201,122,109,.35)' }}>
                    <td>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0" style={{ background: av.bg, color: av.color }}>
                          {u.activo ? iniciales(u.nombre) : <UserX className="w-3.5 h-3.5" />}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: u.activo ? '#263442' : '#8A4A42' }}>{u.nombre}</p>
                          <p className="text-xs truncate" style={{ color: '#627080' }}>{u.usuario ?? (u.vinculado ? 'Cuenta vinculada' : 'Sin cuenta web')}</p>
                        </div>
                      </div>
                    </td>
                    <td><span className="text-sm" style={{ color: '#263442' }}>{etiquetaRol(u.rol)}</span></td>
                    <td className="hidden md:table-cell"><span className="text-sm" style={{ color: '#627080' }}>{u.sucursal}</span></td>
                    <td>
                      {u.vinculado
                        ? <span className="inline-flex items-center gap-1.5 text-sm" style={{ color: '#263442' }}><Link2 className="w-3.5 h-3.5" style={{ color: '#047857' }} aria-hidden="true" />Vinculada</span>
                        : <span className="text-sm" style={{ color: '#627080' }}>Sin cuenta web</span>}
                    </td>
                    <td className="hidden lg:table-cell"><Estado label={u.activo ? 'Activo' : 'Inactivo'} color="red" normal={u.activo} /></td>
                    <td>
                      <div className="flex items-center justify-end gap-1">
                        <button className="action-btn" title="Ver" aria-label={`Ver a ${u.nombre}`} onClick={() => setSelectedUser(u)}><Eye className="w-4 h-4" /></button>
                        {u.activo && !u.vinculado && (
                          <button className="action-btn" title="Crear cuenta web" aria-label={`Crear cuenta web de ${u.nombre}`} onClick={() => abrirVincular(u)}>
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
          <EmptyState icon={Users} title="No se pudieron cargar los usuarios" />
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
            <div className="px-6 pt-6 pb-5 flex items-center gap-4" style={{ borderBottom: '1px solid #E8EBEF' }}>
              <div className="w-16 h-16 rounded-2xl flex items-center justify-center text-xl font-bold flex-shrink-0" style={{ background: av.bg, color: av.color }}>
                {u.activo ? iniciales(u.nombre) : <UserX className="w-6 h-6" />}
              </div>
              <div>
                <p className="text-lg font-bold leading-tight" style={{ color: '#263442' }}>{u.nombre}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge label={etiquetaRol(u.rol)} color={roleColor[u.rol] ?? 'gray'} />
                  {!u.activo && <Badge label="Inactivo" color="red" />}
                </div>
              </div>
            </div>

            <div className="px-6 py-5 grid grid-cols-1 gap-3">
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F2F3F5' }}>
                <Building2 className="w-4 h-4 flex-shrink-0" style={{ color: '#627080' }} />
                <div>
                  <p className="text-xs font-semibold" style={{ color: '#627080' }}>Sucursal</p>
                  <p className="text-sm font-semibold" style={{ color: '#263442' }}>{nombreSucursal(u.sucursal_id)}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 p-3 rounded-xl" style={{ background: '#F2F3F5' }}>
                {u.vinculado ? <Mail className="w-4 h-4 flex-shrink-0" style={{ color: '#047857' }} /> : <Unlink className="w-4 h-4 flex-shrink-0" style={{ color: '#627080' }} />}
                <div className="min-w-0">
                  <p className="text-xs font-semibold" style={{ color: '#627080' }}>Acceso a la app web</p>
                  <p className="text-sm font-semibold truncate" style={{ color: '#263442' }}>
                    {u.vinculado ? 'Cuenta vinculada' : 'Sin cuenta vinculada: solo entra en la caja'}
                  </p>
                </div>
              </div>
            </div>

            <div className="px-6 pb-6 flex gap-2">
              <button className="btn-secondary flex-1" onClick={() => setSelectedUser(null)}>Cerrar</button>
              {u.activo && !u.vinculado && (
                <button className="btn-primary flex-1 flex items-center justify-center gap-2" onClick={() => abrirVincular(u)}>
                  <Link2 className="w-4 h-4" /> Crear cuenta web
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
          onCreado={(u) => { setCreando(false); recargar(); setPorVincular(u) }}
        />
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
