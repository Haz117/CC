import { useNavigate } from 'react-router-dom'
import { useState, useEffect, useMemo } from 'react'
import { Building2, MapPin, Monitor, Banknote, LayoutGrid, LayoutList, Search, Target, Warehouse, HandCoins, Store, Users, Truck } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { SkeletonCardGrid } from '../components/Skeleton'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import SearchInput from '../components/SearchInput'
import PageHeader from '../components/PageHeader'
import Segmentado from '../components/Segmentado'
import TituloTarjeta from '../components/TituloTarjeta'
import FilaDesglose from '../components/FilaDesglose'
import KpiBar from '../components/KpiBar'
import Pagination from '../components/Pagination'
import VerMas from '../components/VerMas'
import { usePorPartes } from '../hooks/usePorPartes'
import EmptyState from '../components/EmptyState'
import AvisoError from '../components/AvisoError'
import { useDebounce } from '../hooks/useDebounce'
import { usePersistedState } from '../hooks/usePersistedState'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import { useConsulta } from '../hooks/useConsulta'
import { useSucursales } from '../hooks/useSucursales'
import { listarVentasDelMes, listarDevoluciones } from '../api/ventas'
import { listarTurnosAbiertos } from '../api/cajas'
import { listarMetas, listarSaldosCredito, listarUsuariosSlim } from '../api/organizacion'
import { ventasPorSucursal, sumarPorSucursal, soloLoCargado, hojaValida } from '../lib/calculos'
import { pesos, pesosCorto, pesosEje, inicioDelMes, inicioDelDia, plural, mesLargo, sinAcentos, contiene } from '../utils/fmt'
import Grafica from '../components/Grafica'
import { crecerBarras } from '../lib/cifras'

const PER_PAGE = 8
// Con más barras que estas los nombres ya no se leen; las demás están en la lista de abajo
const EN_GRAFICA = 8
const corta = (nombre) => (nombre.length > 11 ? `${nombre.slice(0, 10).trimEnd()}…` : nombre)

// Avance de la meta contra lo que ya debería llevar el mes a la fecha.
function ritmoDe(avance) {
  if (avance == null) return { color: '#59636F', clase: 'progress-fill-orange' }
  const hoy = new Date()
  const esperado = hoy.getDate() / new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() * 100
  if (avance >= esperado)       return { color: '#146C34', clase: 'progress-fill-green' }
  if (avance >= esperado * 0.8) return { color: '#8A5100', clase: 'progress-fill-amber' }
  return { color: '#B42318', clase: 'progress-fill-red' }
}

function ViewToggle({ viewMode, setViewMode }) {
  return (
    <Segmentado
      opciones={[{ valor: 'table', texto: 'Tabla', icono: LayoutList }, { valor: 'cards', texto: 'Tarjetas', icono: LayoutGrid }]}
      value={viewMode}
      onChange={setViewMode}
      etiqueta="Vista"
    />
  )
}

export default function Sucursales() {
  const navigate = useNavigate()
  const { sucursales, nombreCorto, cargando: cargandoSucursales, error: errorSucursales } = useSucursales()

  const [search, setSearch]             = useEstadoSesion('sucursales:buscar', '')
  const debouncedSearch = useDebounce(search)
  const [hoja, setPage]                 = useState(1)
  const [viewMode, setViewMode]         = usePersistedState('sucursales-view', 'cards')
  const [filterStatus, setFilterStatus] = useEstadoSesion('sucursales:estado', 'Todas')

  // Lo que llega ya viene limitado por la base: el administrador ve todas las sucursales y el supervisor la suya.
  const desdeMes = inicioDelMes().toISOString()
  const { datos, cargando, error, recargar } = useConsulta(async () => {
    const [ventas, devoluciones, metas, saldos, usuarios, abiertas] = await Promise.all([
      listarVentasDelMes({ desde: desdeMes }), listarDevoluciones({ desde: desdeMes }),
      listarMetas(), listarSaldosCredito(), listarUsuariosSlim(), listarTurnosAbiertos(),
    ])
    return { ventas, devoluciones, metas, saldos, usuarios, abiertas }
  }, [desdeMes])

  // Si no cupieron todas las ventas del mes, el avance saldría bajo sin serlo: no se calcula
  const parcial = Boolean(datos?.ventas.truncado && !datos.ventas.porDia)

  const data = useMemo(() => {
    const ventas = datos?.ventas.porDia ? sumarPorSucursal(datos.ventas.porDia) : ventasPorSucursal(datos?.ventas.filas ?? [], soloLoCargado(datos?.ventas, datos?.devoluciones).devoluciones)
    const desdeHoy = inicioDelDia().toISOString()
    const deHoy = (lista) => (lista ?? []).filter(x => x.fecha >= desdeHoy)
    const hoy = ventasPorSucursal(deHoy(datos?.ventas.filas), deHoy(datos?.devoluciones))
    const metas  = new Map((datos?.metas ?? []).map(m => [m.sucursal_id, m.meta_centavos]))
    const saldos = new Map((datos?.saldos ?? []).map(s => [s.sucursal_id, s.saldo_centavos]))
    const contar = (lista) => {
      const mapa = new Map()
      for (const x of lista ?? []) mapa.set(x.sucursal_id, (mapa.get(x.sucursal_id) ?? 0) + 1)
      return mapa
    }
    const usuarios = contar(datos?.usuarios?.filter(u => u.activo !== false))
    const cajas    = contar(datos?.abiertas)

    return sucursales.map(s => {
      const vendido = ventas.get(s.id)?.centavos ?? 0
      const meta = metas.get(s.id) ?? null
      return {
        ...s,
        activa: s.activo !== false,
        vendido,
        hoy: hoy.get(s.id)?.centavos ?? 0,
        tickets: ventas.get(s.id)?.tickets ?? 0,
        meta,
        avance: meta && !parcial ? Math.round(vendido / meta * 100) : null,
        saldo: saldos.get(s.id) ?? null,
        usuarios: usuarios.get(s.id) ?? 0,
        cajas: cajas.get(s.id) ?? 0,
      }
    })
  }, [sucursales, datos, parcial])

  const filtered = useMemo(() => {
    const q = sinAcentos(debouncedSearch.trim())
    return data.filter(s =>
      (!q || contiene(s.nombre, q) || contiene(s.direccion, q)) &&
      (filterStatus === 'Todas' || (filterStatus === 'Activas' ? s.activa : !s.activa))
    ).sort((a, b) => (a.tipo === 'RUTA') - (b.tipo === 'RUTA')) // las tiendas primero; los camiones, al final
  }, [data, debouncedSearch, filterStatus])

  const stats = useMemo(() => {
    let vendido = 0, meta = 0, saldo = 0, cajas = 0
    for (const s of data) {
      vendido += s.vendido
      meta    += s.meta ?? 0
      saldo   += Math.max(0, s.saldo ?? 0)
      cajas   += s.cajas
    }
    return { vendido, meta, saldo, cajas, avance: meta && !parcial ? Math.round(vendido / meta * 100) : null }
  }, [data, parcial])

  // Solo las tiendas entran al comparativo de ventas (el almacén no vende al público y las rutas venden
  // desde el camión: sus ventas están en Rutas).
  const tiendas = useMemo(
    () => data.filter(s => !s.es_almacen && s.tipo !== 'RUTA').sort((a, b) => b.vendido - a.vendido),
    [data],
  )
  const abiertasAlPublico = tiendas.filter(s => s.activa).length
  const rutas = data.filter(s => s.tipo === 'RUTA' && s.activa).length
  const enGrafica = tiendas.slice(0, EN_GRAFICA)
  // Primero la que va más atrasada, que es la que hay que atender
  const metasVistas = usePorPartes(useMemo(() => tiendas.filter(s => s.avance != null).sort((a, b) => a.avance - b.avance), [tiendas]))
  const rango = (id) => tiendas.findIndex(s => s.id === id) + 1

  useEffect(() => { setPage(1) }, [debouncedSearch, filterStatus])

  const mes = mesLargo()
  const verVentas = (id) => {
    try { sessionStorage.setItem('ventas:sucursal', JSON.stringify(id)); sessionStorage.removeItem('ventas:buscar') } catch { /* se abre sin filtro */ }
    navigate('/ventas')
  }
  const page = hojaValida(hoja, filtered.length, PER_PAGE)
  const paginadas = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  // No tener sucursales (o no poder cargarlas) no es lo mismo que una búsqueda sin resultados
  const vacio = error || errorSucursales
    ? { icon: Store, title: 'No se pudieron cargar las sucursales' }
    : data.length === 0
      ? { icon: Store, title: 'Todavía no hay sucursales', subtitle: 'Aparecen aquí en cuanto se dan de alta en la caja del almacén y se suben.' }
      : { icon: Search, title: 'Sin resultados', subtitle: 'Intenta con otro término o limpia los filtros.' }

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const estadoKpi = cargando || cargandoSucursales ? 'cargando' : datos === undefined ? 'error' : null

  const toolbar = (
    <div className="data-toolbar">
      <div className="data-toolbar-row">
        <div style={{ flex: 1, minWidth: 200 }}>
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nombre o dirección…" resultCount={filtered.length} />
        </div>
        <div className="filtros-sucursales">
          <Segmentado
            opciones={['Todas', 'Activas', 'Inactivas'].map(f => ({ valor: f, texto: f }))}
            value={filterStatus}
            onChange={setFilterStatus}
            etiqueta="Estado"
          />
          <ViewToggle viewMode={viewMode} setViewMode={setViewMode} />
        </div>
      </div>
      {/* Con error no hay cifras que resumir: "0 sucursales · $0.00" se leería como dato real */}
      {!estadoKpi && (
        <div className="data-toolbar-footer">
          <div className="toolbar-summary">
            <span><b>{filtered.length}</b> sucursal{filtered.length !== 1 ? 'es' : ''}</span>
          </div>
          <span className="toolbar-summary">Ventas de {mes}: <b>{pesos(stats.vendido)}</b></span>
        </div>
      )}
    </div>
  )

  return (
    <div className="space-y-6">

      <PageHeader breadcrumb="Sucursales" title="Sucursales" />

      <KpiBar estado={estadoKpi} items={[
        { icon: Building2, label: 'Tiendas', value: abiertasAlPublico, sub: rutas ? `y ${plural(rutas, 'ruta')}` : 'activas' },
        { icon: Monitor, label: 'Cajas abiertas', value: stats.cajas,             good: stats.cajas > 0, sub: 'en este momento',
          onClick: () => navigate('/cajas'), ayuda: 'Ir a Cortes de caja para ver quién está cobrando' },
        { icon: Banknote, label: 'Ventas del mes', value: pesosCorto(stats.vendido), sub: mes },
        { icon: Target, label: 'Avance de meta', value: stats.avance == null ? '—' : `${stats.avance}%`, sub: stats.meta ? `meta ${pesosCorto(stats.meta)}` : 'sin meta este mes' },
        { icon: HandCoins, label: 'Lo que deben', value: pesosCorto(stats.saldo), alert: stats.saldo > 0, sub: 'saldo por pagar' },
      ]} />

      <AvisoError error={error || errorSucursales} onReintentar={recargar} />

      {parcial && (
        <p className="text-xs font-semibold rounded-2xl px-4 py-3" style={{ color: '#B45309', background: '#FFF1E5', border: '1px solid #F2C7A1' }}>
          El mes tiene {datos.ventas.total.toLocaleString('es-MX')} ventas y solo se sumaron las más recientes: las ventas del mes son parciales y no se puede sacar el avance de la meta.
        </p>
      )}

      {/* ══ Resumen visual ════════════════════════════════════════ */}
      {/* Si no se pudieron traer las ventas, no se pinta «$0.00» como si nadie hubiera vendido */}
      {!estadoKpi && tiendas.length > 1 && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="card p-5 flex flex-col lg:col-span-3">
            <TituloTarjeta icon={Store} titulo="Ventas del mes por sucursal">{tiendas.length > EN_GRAFICA ? `las ${EN_GRAFICA} que más venden` : null}</TituloTarjeta>
            {/* La gráfica ocupa el alto que le deje la tarjeta de al lado */}
            <div style={{ flex: 1, minHeight: 160, position: 'relative' }}>
            <div style={{ position: 'absolute', inset: 0 }}>
            <Grafica titulo="Ventas del mes por sucursal" datos={enGrafica.map(s => ({ n: nombreCorto(s.id), v: s.vendido / 100 }))} etiqueta="n" valor="v">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enGrafica.map(s => ({ id: s.id, name: nombreCorto(s.id), ventas: s.vendido / 100, meta: s.meta, avance: s.avance, activa: s.activa }))} maxBarSize={32} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E6DED6" />
                <XAxis dataKey="name" interval={window.innerWidth < 640 ? 'preserveStartEnd' : 0} tickFormatter={corta} tick={{ fontSize: 10, fill: '#59636F' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: '#59636F' }} axisLine={false} tickLine={false} width={46} tickCount={4} tickFormatter={pesosEje} />
                <Tooltip
                  cursor={{ fill: '#FFF1E5' }}
                  content={({ active, payload, label }) => active && payload?.length ? (
                    <div style={{ background: '#fff', border: '1px solid #E6DED6', borderRadius: 10, padding: '6px 12px', boxShadow: '0 4px 16px rgba(180,83,9,.12)' }}>
                      <p style={{ fontSize: 11, color: '#59636F', fontWeight: 700 }}>{label}</p>
                      <p style={{ fontSize: 13, color: '#B45309', fontWeight: 800 }}>{pesos(payload[0].value * 100)}</p>
                      {payload[0].payload.meta && <p style={{ fontSize: 11, color: '#59636F' }}>Meta: {pesos(payload[0].payload.meta)}{payload[0].payload.avance != null && ` · ${payload[0].payload.avance}%`}</p>}
                    </div>
                  ) : null}
                />
                <Bar {...crecerBarras()} dataKey="ventas" radius={[5, 5, 0, 0]}>
                  {enGrafica.map(s => <Cell key={s.id} fill={s.activa ? '#B45309' : '#E6DED6'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            </Grafica>
            </div>
            </div>
          </div>

          <div className="card p-5 flex flex-col gap-3.5 lg:col-span-2">
            <TituloTarjeta icon={Target} titulo="Avance de la meta mensual" className="mb-1" />
            {metasVistas.visibles.map(s => {
              const r = ritmoDe(s.avance)
              return (
                <FilaDesglose key={s.id} etiqueta={nombreCorto(s.id)} cuenta={`meta ${pesosCorto(s.meta)}`}
                  derecha={`${s.avance}%`} tonoDerecha={r.color} pct={Math.min(100, s.avance)} color={r.color} />
              )
            })}
            <VerMas {...metasVistas.pieza} />
            {parcial && <p className="text-xs" style={{ color: '#59636F' }}>Son demasiadas ventas para sumar el mes aquí.</p>}
            {tiendas.every(s => !s.meta) && (
              <p className="text-xs" style={{ color: '#59636F' }}>No hay metas capturadas para {mes}.</p>
            )}
            <div className="mt-auto pt-3 flex items-center justify-between" style={{ borderTop: '1px solid #E6DED6' }}>
              <span className="text-xs" style={{ color: '#59636F' }}>Total del mes</span>
              <span className="text-sm font-bold" style={{ color: '#20242A' }}>{pesos(stats.vendido)}</span>
            </div>
          </div>
        </div>
      )}

      {/* ── Data section ─────────────────────────────────────── */}
      {cargando || cargandoSucursales ? <SkeletonCardGrid count={5} /> : <>

        {/* ── CARDS VIEW ── */}
        {viewMode === 'cards' && <>
          <div className="card overflow-hidden">{toolbar}</div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginadas.map((s, i) => {
              const r = ritmoDe(s.avance)
              const puesto = rango(s.id)
              return (
                <div key={s.id}
                  className="card card-glow p-5 flex flex-col gap-3.5 animate-fade-in-up"
                  style={{ animationDelay: `${Math.min(i * 60, 200)}ms`, borderColor: !s.activa ? 'rgba(180,35,24,.25)' : undefined }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {s.es_almacen
                        ? <Warehouse className="w-5 h-5 flex-shrink-0" style={{ color: '#59636F' }} strokeWidth={1.9} aria-hidden="true" />
                        : <Store className="w-5 h-5 flex-shrink-0" style={{ color: s.activa ? '#59636F' : '#B42318' }} strokeWidth={1.9} aria-hidden="true" />}
                      <div className="min-w-0">
                        {s.es_almacen || s.tipo === 'RUTA'
                          ? <p className="text-sm font-bold leading-snug line-clamp-2" style={{ color: '#20242A' }}>{s.nombre}</p>
                          : <button type="button" onClick={() => verVentas(s.id)} title="Ver sus ventas" className="text-sm font-bold leading-snug line-clamp-2 text-left hover:underline" style={{ color: '#B45309' }}>{s.nombre}</button>}
                        {s.direccion && (
                          <p className="text-xs flex items-center gap-1 mt-0.5" style={{ color: '#59636F' }} title={s.direccion}>
                            <MapPin className="w-3 h-3 flex-shrink-0" /><span className="truncate">{s.direccion}</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5 flex-shrink-0">
                      {!s.activa && <Badge label="Inactiva" color="red" />}
                      {/* El lugar en ventas dicho con palabras, no con un "#2" en un cuadrito */}
                      {!s.es_almacen && s.activa && s.vendido > 0 && puesto > 0 && tiendas.length > 1 && (
                        <span className="text-[0.6875rem] font-medium" style={{ color: '#59636F' }}>{puesto}.º en ventas</span>
                      )}
                    </div>
                  </div>

                  <>
                    {s.tipo !== 'RUTA' && <dl className="datos-fila">
                      <div><dt><Monitor size={13} aria-hidden="true" />Cajas abiertas</dt><dd>{s.cajas}</dd></div>
                      <div><dt><Banknote size={13} aria-hidden="true" />Ventas de hoy</dt><dd>{pesosCorto(s.hoy)}</dd></div>
                      <div><dt><Banknote size={13} aria-hidden="true" />Ventas del mes</dt><dd>{pesosCorto(s.vendido)}</dd></div>
                    </dl>}

                    {s.meta ? (
                      <div>
                        <div className="flex justify-between text-xs mb-1.5">
                          <span className="font-medium" style={{ color: '#59636F' }}>Meta del mes · {pesosCorto(s.meta)}</span>
                          {s.avance != null && <span className="font-bold" style={{ color: r.color }}>{s.avance}%</span>}
                        </div>
                        {s.avance != null && <div className="progress-track">
                          <div className={`progress-fill ${r.clase}`} style={{ width: `${Math.min(100, s.avance)}%` }} />
                        </div>}
                      </div>
                    ) : !s.es_almacen && s.tipo !== 'RUTA' && (
                      <p className="text-xs" style={{ color: '#59636F' }}>Sin meta capturada para {mes}.</p>
                    )}

                    {s.tipo === 'RUTA' && (
                      <div className="flex items-center gap-2.5 border-t pt-3 mt-auto" style={{ borderColor: '#E6DED6' }}>
                        <Truck className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
                        <span className="text-xs" style={{ color: '#59636F' }}>Ruta: vende desde el camión. Sus ventas están en Rutas y camiones.</span>
                      </div>
                    )}

                    {s.es_almacen && (
                      <div className="flex items-center gap-2.5 border-t pt-3 mt-auto" style={{ borderColor: '#E6DED6' }}>
                        <Warehouse className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
                        <span className="text-xs" style={{ color: '#59636F' }}>Almacén central: surte a las sucursales</span>
                      </div>
                    )}

                    {s.saldo != null && (
                      <div className="flex items-center gap-2.5 border-t pt-3 mt-auto" style={{ borderColor: '#E6DED6' }}>
                        <HandCoins className="w-4 h-4 flex-shrink-0" style={{ color: s.saldo > 0 ? '#8A5100' : '#146C34' }} />
                        <span className="text-xs" style={{ color: '#59636F' }}>
                          {s.saldo > 0
                            ? <>Debe al almacén <strong style={{ color: '#8A5100' }}>{pesos(s.saldo)}</strong></>
                            : 'No le debe al almacén'}
                        </span>
                      </div>
                    )}
                  </>
                </div>
              )
            })}
            {filtered.length === 0 && (
              <EmptyState className="col-span-full" {...vacio} />
            )}
          </div>
          {filtered.length > PER_PAGE && (
            <div className="card overflow-hidden">
              <Pagination total={filtered.length} page={page} perPage={PER_PAGE} onChange={setPage} />
            </div>
          )}
        </>}

        {/* ── TABLE VIEW ── */}
        {viewMode === 'table' && (
          <div className="card overflow-hidden">
            {toolbar}

            <div className="section-head">
              <div className="flex items-center gap-2">
                <Building2 className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
                <span className="section-head-text"><strong>Sucursales</strong></span>
                <span style={{ fontSize: '.7rem', color: '#59636F' }}>{filtered.length} encontrada{filtered.length !== 1 ? 's' : ''}</span>
                {stats.inactivas > 0 && (
                  <span className="badge" style={{ background: 'rgba(180,35,24,.1)', color: '#B42318' }}>{stats.inactivas} inactivas</span>
                )}
              </div>
            </div>

            <div className="table-scroll-wrapper">
              <table className="table-modern">
                <thead>
                  <tr>
                    <th>Sucursal</th>
                    <th className="hidden lg:table-cell">Cajas abiertas</th>
                    <th className="hidden lg:table-cell">Usuarios</th>
                    <th>Ventas del mes</th>
                    <th className="hidden md:table-cell">Meta</th>
                    <th className="hidden xl:table-cell">Lo que deben</th>
                    <th>Estado</th>
                  </tr>
                </thead>
                <tbody>
                  {paginadas.map(s => {
                    const r = ritmoDe(s.avance)
                    const sinDatos = <span className="text-xs" style={{ color: '#59636F' }}>—</span>
                    return (
                      <tr key={s.id}>
                        <td>
                          <div className="flex items-center gap-3 min-w-0">
                            {s.es_almacen
                              ? <Warehouse className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
                              : <Store className="w-4 h-4 flex-shrink-0" style={{ color: s.activa ? '#59636F' : '#B42318' }} aria-hidden="true" />}
                            <div className="min-w-0">
                              <p className="text-sm font-semibold truncate" style={{ color: '#20242A' }}>{s.nombre}</p>
                              <p className="text-xs truncate" style={{ color: '#59636F' }}>{s.es_almacen ? 'Almacén central' : s.tipo === 'RUTA' ? 'Ruta (camión)' : s.direccion}</p>
                            </div>
                          </div>
                        </td>
                        <td className="hidden lg:table-cell"><span className="text-sm font-medium" style={{ color: '#59636F' }}>{s.cajas}</span></td>
                        <td className="hidden lg:table-cell"><span className="text-sm font-medium" style={{ color: '#59636F' }}>{s.usuarios}</span></td>
                        <td><span className="text-sm font-semibold" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{pesos(s.vendido)}</span></td>
                        <td className="hidden md:table-cell">
                          {s.meta
                            ? <span className="text-xs font-bold" style={{ color: r.color }}>{s.avance != null && `${s.avance}% `}<span className="font-normal" style={{ color: '#59636F' }}>de {pesosCorto(s.meta)}</span></span>
                            : sinDatos}
                        </td>
                        <td className="hidden xl:table-cell">
                          {s.saldo != null
                            ? <span className="text-sm font-semibold" style={{ color: s.saldo > 0 ? '#8A5100' : '#59636F' }}>{pesos(s.saldo)}</span>
                            : sinDatos}
                        </td>
                        <td><Estado label={s.activa ? 'Activa' : 'Inactiva'} color="red" normal={s.activa} /></td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {filtered.length === 0 && (
              <EmptyState {...vacio} />
            )}

            <Pagination total={filtered.length} page={page} perPage={PER_PAGE} onChange={setPage} />
            <div className="table-foot-row">
              <p className="total-label">Ventas de {mes} · todas las sucursales</p>
              <p className="total-value">{pesos(stats.vendido)}</p>
            </div>
          </div>
        )}

      </>}
    </div>
  )
}
