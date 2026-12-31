import { useMemo, useState } from 'react'
import { Users, Plus, Edit, UserX, Navigation, ShoppingCart, AlertTriangle, KeyRound, Truck, ChevronRight, Warehouse, Route } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import EnVivo from '../components/EnVivo'
import KpiBar from '../components/KpiBar'
import AvisoError from '../components/AvisoError'
import FiltroPeriodo from '../components/FiltroPeriodo'
import SearchInput from '../components/SearchInput'
import Segmentado from '../components/Segmentado'
import Selector from '../components/Selector'
import Pagination from '../components/Pagination'
import { usePaginas } from '../hooks/usePorPartes'
import ElegirUno from '../components/ElegirUno'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import Modal from '../components/Modal'
import ModalFooter from '../components/ModalFooter'
import FormField from '../components/FormField'
import ConfirmDialog from '../components/ConfirmDialog'
import EmptyState from '../components/EmptyState'
import BotonExportar from '../components/BotonExportar'
import { descargarExcel } from '../utils/excel'
import { SkeletonTableRows } from '../components/Skeleton'
import { useConsulta } from '../hooks/useConsulta'
import { usePeriodo } from '../hooks/usePeriodo'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useDebounce } from '../hooks/useDebounce'

import { listarPersonalRuta, guardarPersonalRuta, quitarPersonalRuta, etiquetaRolRuta, ROL_RUTA } from '../api/distribuidores'
import { listarJornadas, listarRutas } from '../api/rutas'
import { listarUsuarios, listarSucursales, crearPersona } from '../api/organizacion'
import { jornadasPorChofer, resumenJornadas } from '../lib/calculos'
import { pesos, plural, rangoCorto, sinAcentos, contiene, ordenNatural } from '../utils/fmt'
import toast from '../utils/toast'

/* Distribuidores: el personal de la app de ruta. Choferes (venden y entregan) y almacenistas (firman la carga y el cierre), cada uno con su PIN de 4 dígitos.
   Al agregar a alguien nuevo se crea también en `usuarios`, sin pasar por otra pantalla. */

const ORDEN_ROL = [ROL_RUTA.CHOFER, ROL_RUTA.ALMACEN]
const COLOR_ROL = { CHOFER: 'orange', ALMACEN: 'teal' }
const PAPELES = [
  { valor: ROL_RUTA.CHOFER,    texto: 'Chofer',    detalle: 'Maneja y vende en la ruta',             icono: Truck },
  { valor: ROL_RUTA.ALMACEN,   texto: 'Almacén',   detalle: 'Entrega la carga y recibe el dinero',   icono: Warehouse },
]

// clopez a partir de «Carlos López»; si ya existe, clopez2
function usuarioLibre(nombre, usuarios) {
  const partes = sinAcentos(nombre.trim().toLowerCase()).replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean)
  const junto = (partes[1] ? partes[0][0] + partes[1] : partes[0] ?? '').slice(0, 26)
  const base = junto.length < 3 ? 'persona' : junto
  const ocupados = new Set(usuarios.map(u => u.usuario?.toLowerCase()))
  let propuesta = base
  for (let n = 2; ocupados.has(propuesta); n++) propuesta = base + n
  return propuesta
}
// Quien solo usa el teléfono del camión no entra a una caja: su contraseña de caja es al azar, nadie la usa
const claveAlAzar = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')

function FormPersona({ persona, personal, rutas, onClose, onGuardado, onQuitar }) {
  const nueva = !persona
  // Al devolver el acceso también hace falta PIN nuevo: el viejo pudo quedar sabido mientras no tenía acceso
  const pidePin = nueva || !persona.activo
  const usuarios = useConsulta(listarUsuarios, [], { activo: nueva })
  const [yaExiste, setYaExiste] = useState(false) // la persona ya está en Usuarios
  const [nombre, setNombre] = useState('')
  const [creada, setCreada] = useState(null) // si falla el PIN después de crearla, no se crea dos veces
  const [listo, setListo] = useState(null)
  const [form, setForm] = useState(() => ({
    usuarioId: persona?.usuario_id ?? '',
    rol: persona?.rol_ruta ?? ROL_RUTA.CHOFER,
    sucursalId: persona?.sucursal_id ?? '',
    pin: '',
  }))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cambiar = (campo) => (valor) => { setForm(f => ({ ...f, [campo]: valor })); setError('') }
  const yaEstan = new Set(personal.map(p => p.usuario_id))
  const candidatos = (usuarios.datos ?? []).filter(u => u.activo && !yaEstan.has(u.id))

  const guardar = async () => {
    if (nueva && !yaExiste && !creada && !nombre.trim()) return setError('Escribe el nombre')
    if (!nueva || yaExiste) { if (!form.usuarioId) return setError('Elige a la persona') }
    if (pidePin && !form.pin) return setError(nueva ? 'Asigna un PIN de 4 números' : 'Para devolverle el acceso asigna un PIN nuevo')
    if (form.pin && !/^\d{4}$/.test(form.pin)) return setError('El PIN son 4 números')
    setGuardando(true)
    try {
      if (!nueva) {
        await guardarPersonalRuta(form)
        toast.success('Cambios guardados', persona.usuario?.nombre_completo ?? '')
        return onGuardado()
      }
      let quien = yaExiste ? candidatos.find(u => u.id === form.usuarioId) : creada
      if (!quien) {
        const almacen = (await listarSucursales()).find(s => s.es_almacen)
        if (!almacen) throw new Error('No se encontró el almacén central. Actualiza la página e intenta de nuevo.')
        const datos = { nombre_completo: nombre.trim(), usuario: usuarioLibre(nombre, usuarios.datos) }
        const { id } = await crearPersona({ nombre: datos.nombre_completo, usuario: datos.usuario, contrasena: claveAlAzar(), rol: 'CAJERO', sucursalId: almacen.id })
        quien = { id, ...datos }
        setCreada(quien)
      }
      await guardarPersonalRuta({ ...form, usuarioId: quien.id })
      setListo({ nombre: quien.nombre_completo, usuario: quien.usuario, pin: form.pin })
    } catch (e) {
      setError(e.message)
      setGuardando(false)
    }
  }

  // El chofer necesita su usuario y su PIN para entrar: se enseñan para dárselos
  if (listo) return (
    <Modal title="Listo, ya puede entrar" onClose={onGuardado}>
      <div className="p-6 space-y-4">
        <p className="text-sm" style={{ color: '#59636F' }}>Dale estos datos a {listo.nombre}. Con ellos entra al teléfono del camión:</p>
        <dl className="grid grid-cols-2 gap-3">
          {[['Usuario', listo.usuario], ['PIN', listo.pin]].map(([t, v]) => (
            <div key={t} className="rounded-xl p-4" style={{ background: '#FFF1E5' }}>
              <dt className="text-xs font-semibold" style={{ color: '#59636F' }}>{t}</dt>
              <dd className="text-xl font-bold break-all" style={{ color: '#20242A' }}>{v}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm" style={{ color: '#59636F' }}>El PIN no se vuelve a mostrar, pero lo puedes cambiar aquí. Si el teléfono ya está abierto en «Empezar el día», ciérralo y ábrelo con señal.</p>
      </div>
      <div className="modal-footer px-6 py-4 flex justify-end" style={{ borderTop: '1px solid #E6DED6' }}>
        <button onClick={onGuardado} data-confirmar className="btn-primary">Entendido</button>
      </div>
    </Modal>
  )

  return (
    <Modal title={nueva ? 'Agregar chofer' : persona.usuario?.nombre_completo} subtitle={nueva ? undefined : persona.usuario?.usuario} onClose={onClose}>
      <div className="p-6 space-y-4">
        {/* Arriba y a la vista: en el teléfono, al fondo del formulario no se alcanzaba a ver */}
        {error && <p key={error} ref={el => el?.scrollIntoView({ block: 'center' })} className="text-sm font-semibold" role="alert" style={{ color: '#B42318' }}>{error}</p>}
        {nueva && <AvisoError error={usuarios.error} onReintentar={usuarios.recargar} />}
        {nueva && !yaExiste && (
          <FormField label="Nombre completo">
            <input className="input-field" autoFocus value={nombre} disabled={Boolean(creada)} placeholder="Ej. Carlos López"
              onChange={e => { setNombre(e.target.value); setError('') }} />
          </FormField>
        )}
        {nueva && yaExiste && (
          <FormField label="Persona">
            {usuarios.cargando ? <p className="text-sm" style={{ color: '#59636F' }}>Cargando usuarios…</p> : candidatos.length ? (
              <Selector value={form.usuarioId} onChange={cambiar('usuarioId')} etiqueta="Persona"
                opciones={[{ valor: '', texto: 'Elige a la persona' }, ...candidatos.map(u => ({ valor: u.id, texto: `${u.nombre_completo} · ${u.usuario}` }))]} />
            ) : (
              <p className="text-sm" style={{ color: '#59636F' }}>Todos los usuarios ya están aquí. Toca «Es alguien nuevo».</p>
            )}
          </FormField>
        )}
        {nueva && !creada && (
          <button type="button" className="text-sm font-semibold" style={{ color: '#B45309', minHeight: 44 }}
            onClick={() => { setYaExiste(!yaExiste); cambiar('usuarioId')('') }}>
            {yaExiste ? 'Es alguien nuevo' : 'Ya está en Usuarios: elegirlo de la lista'}
          </button>
        )}
        <FormField label={nueva ? 'PIN' : 'PIN nuevo'} required={pidePin}>
          <input
            className="input-field"
            inputMode="numeric"
            autoComplete="off"
            maxLength={4}
            placeholder={pidePin ? '4 números' : 'Déjalo vacío para conservar el actual'}
            value={form.pin}
            onChange={e => cambiar('pin')(e.target.value.replace(/\D/g, '').slice(0, 4))}
            style={{ letterSpacing: form.pin ? '.4em' : undefined, fontVariantNumeric: 'tabular-nums' }}
          />
          <p className="text-xs mt-1" style={{ color: '#59636F' }}>Con él entra al teléfono del camión. Dos personas pueden tener el mismo.</p>
        </FormField>
        <ElegirUno titulo="¿Qué va a hacer?" opciones={PAPELES} value={form.rol} onChange={(rol) => { cambiar('rol')(rol); if (nueva && rol === ROL_RUTA.ALMACEN) cambiar('sucursalId')('') }} />
        {/* Quien está en el almacén atiende a todos los camiones: no hay ruta que elegir */}
        {!(form.rol === ROL_RUTA.ALMACEN && !form.sucursalId) && rutas.length > 0 && (
          <ElegirUno titulo="¿En qué ruta sale?" value={form.sucursalId} onChange={cambiar('sucursalId')}
            opciones={[{ valor: '', texto: 'Cualquier ruta', icono: Route }, ...rutas.map(ru => ({ valor: ru.sucursal_id, texto: ru.nombre, icono: Truck }))]}
            ayuda="Si no estás seguro, déjalo en «Cualquier ruta». Se puede cambiar después." />
        )}
        {/* En celular la tabla no trae columna de acciones: quitar el acceso también se hace desde aquí */}
        {!nueva && persona.activo && (
          <button type="button" onClick={() => onQuitar(persona)} className="text-sm font-semibold flex items-center gap-1.5" style={{ color: '#B42318', minHeight: 44 }}>
            <UserX className="w-4 h-4" aria-hidden="true" /> Dar de baja del teléfono del camión
          </button>
        )}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando || (nueva && (!usuarios.datos || (yaExiste && !candidatos.length)))} confirmLabel={guardando ? 'Guardando…' : nueva ? 'Agregar' : !persona.activo ? 'Volver a dar de alta' : 'Guardar'} />
    </Modal>
  )
}

export default function Distribuidores() {
  const periodo = usePeriodo('semana', 'distribuidores')
  const { dateFrom, dateTo, desde, hasta } = periodo
  const [search, setSearch] = useEstadoSesion('distribuidores:buscar', '')
  const debouncedSearch = useDebounce(search)
  const [rol, setRol] = useEstadoSesion('distribuidores:rol', 'TODOS')
  const [editando, setEditando] = useState(undefined) // undefined: cerrado · null: nueva · persona: editar
  const [quitando, setQuitando] = useState(null)

  const personal = useConsulta(listarPersonalRuta)
  const jornadas = useConsulta(() => listarJornadas({ desde, hasta }), [desde, hasta], { enVivo: ['ruta_envios'] })
  const rutas = useConsulta(listarRutas)
  useEscapeKey(() => { setEditando(undefined); setQuitando(null) })

  const nombreRuta = useMemo(() => {
    const porId = new Map((rutas.datos ?? []).map(ru => [ru.sucursal_id, ru.nombre]))
    return (id) => (id ? porId.get(id) ?? '—' : 'Cualquier ruta')
  }, [rutas.datos])

  const porChofer = useMemo(() => new Map(jornadasPorChofer(jornadas.datos ?? []).map(f => [f.chofer_id, f])), [jornadas.datos])
  const r = useMemo(() => resumenJornadas(jornadas.datos ?? []), [jornadas.datos])

  const filas = useMemo(() => {
    const q = sinAcentos(debouncedSearch.trim())
    return (personal.datos ?? [])
      .filter(p => rol === 'TODOS' || p.rol_ruta === rol)
      .filter(p => !q || [p.usuario?.nombre_completo, p.usuario?.usuario].some(x => contiene(x, q)))
      .sort((a, b) => (b.activo - a.activo) || (ORDEN_ROL.indexOf(a.rol_ruta) - ORDEN_ROL.indexOf(b.rol_ruta))
        || ordenNatural(a.usuario?.nombre_completo, b.usuario?.nombre_completo))
  }, [personal.datos, rol, debouncedSearch])

  const vistas = usePaginas(filas)

  const activos = (personal.datos ?? []).filter(p => p.activo)
  const cuantos = (rolRuta) => activos.filter(p => p.rol_ruta === rolRuta).length
  const error = personal.error || jornadas.error
  const estadoKpi = personal.cargando || jornadas.cargando ? 'cargando' : personal.datos === undefined || jornadas.datos === undefined ? 'error' : null

  // Lo que se ve (con filtro y búsqueda) a Excel, con lo de cada quien en el periodo elegido
  const exportar = () => descargarExcel(filas.map(p => {
    const st = porChofer.get(p.usuario_id)
    return {
      nombre: p.usuario?.nombre_completo ?? '', usuario: p.usuario?.usuario ?? '', papel: etiquetaRolRuta(p.rol_ruta),
      ruta: nombreRuta(p.sucursal_id), en_telefono: p.activo ? 'Activo' : 'Dado de baja',
      jornadas: st?.jornadas ?? 0, vendido: ((st?.vendido ?? 0) / 100).toFixed(2),
      merma: ((st?.merma ?? 0) / 100).toFixed(2), a_cargo: ((st?.aCargo ?? 0) / 100).toFixed(2),
    }
  }), `personal_ruta_${dateFrom}_${dateTo}`, 'Personal de rutas', rangoCorto(dateFrom, dateTo))

  const quitar = async () => {
    const p = quitando
    setQuitando(null)
    try {
      await quitarPersonalRuta(p.usuario_id)
      toast.success('Acceso quitado', p.usuario?.nombre_completo)
      personal.recargar()
    } catch (e) {
      toast.error('No se pudo quitar el acceso', e.message)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Choferes"
        estado={<EnVivo actualizando={personal.actualizando || jornadas.actualizando} error={error} />}>
        <button className="btn-primary" onClick={() => setEditando(null)} disabled={personal.datos === undefined}>
          <Plus className="w-4 h-4" /> Agregar chofer
        </button>
      </PageHeader>

      <div className="barra-filtros">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nombre o usuario…" resultCount={filas.length} className="barra-filtros-busqueda" />
        <FiltroPeriodo periodo={periodo} />
      </div>

      <KpiBar estado={estadoKpi} items={[
        { icon: Users, label: 'Choferes', value: cuantos(ROL_RUTA.CHOFER), sub: `${cuantos(ROL_RUTA.ALMACEN)} de almacén` },
        { icon: Navigation, label: 'En ruta ahora', value: r.enRuta, good: r.enRuta > 0, sub: r.sinCerrar ? `${r.sinCerrar} sin cerrar` : r.enRuta ? 'vendiendo' : 'ninguno' },
        { icon: ShoppingCart, label: 'Vendido', value: pesos(r.vendido), sub: rangoCorto(dateFrom, dateTo) },
        { icon: AlertTriangle, label: 'A cargo de choferes', value: pesos(r.aCargo), alert: r.aCargo > 0, sub: r.conCargo ? plural(r.conCargo, 'jornada') : '—' },
      ]} />

      <AvisoError error={error} onReintentar={() => { personal.recargar(); jornadas.recargar() }} />

      {personal.cargando ? <SkeletonTableRows /> : (
        <div className="card overflow-hidden" data-recorrido="personal">
          <div className="section-head">
            <div className="flex items-center gap-2 flex-wrap">
              <KeyRound className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Personal de ruta</strong></span>
              <span style={{ fontSize: '.75rem', color: '#59636F' }}>{rangoCorto(dateFrom, dateTo)}</span>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <Segmentado
                opciones={[{ valor: 'TODOS', texto: 'Todos' }, ...ORDEN_ROL.map(x => ({ valor: x, texto: etiquetaRolRuta(x) }))]}
                value={rol}
                onChange={setRol}
                etiqueta="Filtrar por rol"
              />
              <BotonExportar disabled={!filas.length} onClick={exportar} />
            </div>
          </div>
          {/* Celular: un renglón por persona; al tocarlo se edita (y desde ahí se quita el acceso) */}
          <ul className="sm:hidden lista-movil">
            {vistas.visibles.map(p => {
              const stats = porChofer.get(p.usuario_id)
              // Quien firma en el almacén y también sale a vender se ve con sus ventas y lo que tiene a cargo
              const esChofer = p.rol_ruta === ROL_RUTA.CHOFER || stats?.jornadas > 0
              return (
                <li key={p.usuario_id} style={p.activo ? undefined : { opacity: 0.6 }}>
                  <button type="button" onClick={() => setEditando(p)} className="lista-movil-fila">
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold truncate" style={{ color: '#20242A' }}>{p.usuario?.nombre_completo ?? '—'}</span>
                      {/* Lo que debe va arriba: en el renglón de abajo se cortaba. Ser chofer es lo normal y no se repite */}
                      {esChofer && stats?.aCargo > 0
                        ? <Badge label={`Debe ${pesos(stats.aCargo)}`} color="red" />
                        : p.rol_ruta !== ROL_RUTA.CHOFER && <Badge label={etiquetaRolRuta(p.rol_ruta)} color={COLOR_ROL[p.rol_ruta]} />}
                    </span>
                    <span className="flex items-center justify-between gap-3 mt-1">
                      <span className="text-xs truncate" style={{ color: '#59636F' }}>
                        {[
                          !p.activo && 'Dado de baja',
                          stats?.enRuta && 'en ruta ahora',
                          esChofer && `${pesos(stats?.vendido ?? 0)} en ${plural(stats?.jornadas ?? 0, 'jornada')}`,
                          !esChofer && nombreRuta(p.sucursal_id),
                        ].filter(Boolean).join(' · ')}
                      </span>
                      <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#CFC5BB' }} aria-hidden="true" />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla del personal de ruta">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Persona</th>
                  <th>Rol</th>
                  <th className="hidden md:table-cell">Ruta</th>
                  <th>Vendido</th>
                  <th className="hidden md:table-cell">A cargo</th>
                  <th>En el teléfono</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {vistas.visibles.map(p => {
                  const stats = porChofer.get(p.usuario_id)
                  // Quien firma en el almacén y también sale a vender se ve con sus ventas y lo que tiene a cargo
              const esChofer = p.rol_ruta === ROL_RUTA.CHOFER || stats?.jornadas > 0
                  return (
                    <tr key={p.usuario_id} style={p.activo ? undefined : { opacity: 0.6 }}>
                      <td>
                        <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{p.usuario?.nombre_completo ?? '—'}</p>
                        <p className="text-xs" style={{ color: '#59636F' }}>{p.usuario?.usuario ?? ''}{stats?.enRuta ? ' · en ruta ahora' : ''}</p>
                      </td>
                      <td><Estado label={etiquetaRolRuta(p.rol_ruta)} normal /></td>
                      <td className="hidden md:table-cell"><span className="text-sm" style={{ color: '#59636F' }}>{nombreRuta(p.sucursal_id)}</span></td>
                      <td>
                        {esChofer ? (
                          <>
                            <p className="text-sm font-semibold" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{pesos(stats?.vendido ?? 0)}</p>
                            <p className="text-xs" style={{ color: '#59636F' }}>{plural(stats?.jornadas ?? 0, 'jornada')}</p>
                            {stats?.merma > 0 && <p className="text-xs" style={{ color: '#8A5100' }}>merma {pesos(stats.merma)}</p>}
                          </>
                        ) : <span className="text-sm" style={{ color: '#59636F' }}>—</span>}
                      </td>
                      <td className="hidden md:table-cell">
                        {esChofer && stats?.aCargo
                          ? <span className="text-sm font-semibold" style={{ color: '#B42318' }}>{pesos(stats.aCargo)}</span>
                          : <span className="text-sm" style={{ color: '#59636F' }}>—</span>}
                      </td>
                      <td><Estado label={p.activo ? 'Puede entrar' : 'Dado de baja'} color="gray" normal={p.activo} /></td>
                      <td>
                        <div className="flex gap-1">
                          <button onClick={() => setEditando(p)} className="action-btn" title={p.activo ? 'Editar' : 'Devolver acceso'} aria-label={`Editar a ${p.usuario?.nombre_completo}`}>
                            <Edit className="w-4 h-4" />
                          </button>
                          {p.activo && (
                            <button onClick={() => setQuitando(p)} className="action-btn" title="Quitar acceso" aria-label={`Quitar acceso a ${p.usuario?.nombre_completo}`}>
                              <UserX className="w-4 h-4" />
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
          <Pagination {...vistas.pieza} />
          {personal.datos !== undefined && filas.length === 0 && (
            (personal.datos ?? []).length ? (
              <EmptyState icon={Users} title="Sin resultados" subtitle="Nadie coincide con la búsqueda o el filtro." />
            ) : (
              <EmptyState icon={Truck} title="Nadie tiene acceso todavía"
                subtitle="Da acceso a choferes y almacenistas: en el teléfono del camión cada quien entra con su usuario y su PIN.">
                <button type="button" className="btn-primary mt-3" onClick={() => setEditando(null)}><Plus className="w-4 h-4" /> Dar el primer acceso</button>
              </EmptyState>
            )
          )}
        </div>
      )}

      {editando !== undefined && (
        <FormPersona
          persona={editando}
          personal={personal.datos ?? []}
          rutas={rutas.datos ?? []}
          onClose={() => setEditando(undefined)}
          onGuardado={() => { setEditando(undefined); personal.recargar() }}
          onQuitar={(persona) => { setEditando(undefined); setQuitando(persona) }}
        />
      )}
      {quitando && (
        <ConfirmDialog
          title={`¿Quitar acceso a ${quitando.usuario?.nombre_completo}?`}
          message="Ya no podrá entrar ni autorizar con su PIN. Los teléfonos se enteran al empezar el día: si está en ruta, termina su jornada. Sus ventas se conservan."
          confirmLabel="Quitar acceso"
          onConfirm={quitar}
          onCancel={() => setQuitando(null)}
        />
      )}
    </div>
  )
}
