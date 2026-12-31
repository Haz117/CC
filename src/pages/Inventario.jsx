import { useState, useEffect, useMemo } from 'react'
import { Package, Search, AlertTriangle, AlertCircle, LayoutGrid, List, Gauge, Download, Eye, Truck, Barcode, Tags } from 'lucide-react'
import { descargarExcel } from '../utils/excel'
import { BarChart, Bar, XAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { SkeletonCardGrid } from '../components/Skeleton'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import SearchInput from '../components/SearchInput'
import PageHeader from '../components/PageHeader'
import FilaDesglose from '../components/FilaDesglose'
import TituloTarjeta from '../components/TituloTarjeta'
import KpiBar from '../components/KpiBar'
import Pagination from '../components/Pagination'
import { usePorPartes } from '../hooks/usePorPartes'
import VerMas from '../components/VerMas'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import AvisoError from '../components/AvisoError'
import InfoCell from '../components/InfoCell'
import SelectorSucursal from '../components/SelectorSucursal'
import Selector from '../components/Selector'
import Segmentado from '../components/Segmentado'
import Interruptor from '../components/Interruptor'
import TablaGenerica from '../components/TablaGenerica'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useDebounce } from '../hooks/useDebounce'
import { usePersistedState } from '../hooks/usePersistedState'
import { useSearchParams } from 'react-router-dom'
import { useVer } from '../hooks/useVer'
import { useConsulta } from '../hooks/useConsulta'
import { useSucursales } from '../hooks/useSucursales'
import { listarProductos, listarExistencias, listarLimites, listarOrdenesPendientes } from '../api/inventario'
import { hojaValida, armarInventario, NIVEL, esBajo, faltaEn, etiquetaCodigo } from '../lib/calculos'
import { cantidad, plural, sinAcentos, contiene } from '../utils/fmt'
import Promociones from '../components/Promociones'
import Grafica from '../components/Grafica'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import IconoProducto from '../components/IconoProducto'
import { crecerBarras } from '../lib/cifras'

const PER_PAGE = 10
const PER_PAGE_GRID = 12
const MAX_ORDENES = 30
const COLORES = ['#B45309', '#146C34', '#8A5100', '#1D5A9E', '#0F766E', '#B45309']

// La etiqueta, el ícono y el borde avisan de la sucursal que peor está (`nivel`);
// la cifra y su barra son la suma de las sucursales a la vista y se colorean por ese total (`nivelTotal`).
// Solo lleva borde de color lo que avisa algo: un producto en orden no se marca.
const bajo      = (p) => esBajo(p.nivel)
const accent    = (p) => p.nivel === NIVEL.CRITICO ? 'card-accent-red' : p.nivel === NIVEL.BAJO ? 'card-accent-amber' : ''
const tono      = (nivel) => esBajo(nivel) ? nivel.tono : '#B45309'
const tonoTotal = (p) => esBajo(p.nivelTotal) ? p.nivelTotal.tono : '#20242A'
const fill      = (p) => p.nivelTotal === NIVEL.CRITICO ? 'progress-fill-red' : p.nivelTotal === NIVEL.BAJO ? 'progress-fill-amber' : 'progress-fill-green'
// El color de la categoría viene del catálogo; si no es un color válido se usa la paleta.
const colorDe = (color, i) => (/^#[0-9a-f]{6}$/i.test(color ?? '') ? color : COLORES[i % COLORES.length])

/* ── Detalle: existencia por sucursal y presentaciones ─────── */
function DetalleProducto({ producto: p, nombreSucursal, onClose }) {
  const presentaciones = (p.presentaciones ?? []).filter(x => x.activo !== false)
  const existencias = usePorPartes(p.porSucursal, 8)
  return (
    <Modal title={p.nombre} subtitle={p.clave ? `Clave ${p.clave}` : undefined} maxWidth="lg" onClose={onClose}>
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-3 gap-3">
          <InfoCell label="Categoría" value={p.categoria} center />
          <InfoCell label="Se vende por" value={String(p.unidad ?? '—').toLowerCase()} center />
          <InfoCell label="Existencia" value={cantidad(p.existencia, p.unidad)} color={tonoTotal(p)} bold center />
        </div>

        <div>
          <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: '#59636F' }}>Existencia por sucursal</p>
          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid #E6DED6' }}>
            {existencias.visibles.map(s => (
              <div key={s.sucursal_id} className="flex items-center justify-between gap-3 px-4 py-2.5" style={{ borderBottom: '1px solid #E6DED6' }}>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug" style={{ color: '#20242A' }}>{nombreSucursal(s.sucursal_id)}</p>
                  <p className="text-xs" style={{ color: '#59636F' }}>
                    {s.minimo == null ? 'Sin mínimo configurado' : `mín ${cantidad(s.minimo)} · máx ${cantidad(s.maximo)}`}
                  </p>
                </div>
                <div className="flex items-center gap-3 flex-shrink-0">
                  <span className="text-sm font-bold" style={{ color: esBajo(s.nivel) ? s.nivel.tono : '#20242A' }}>
                    {cantidad(s.existencia, p.unidad)}
                  </span>
                  <Estado label={s.nivel.label} color={s.nivel.color} normal={!esBajo(s.nivel)} />
                </div>
              </div>
            ))}
            {p.porSucursal.length === 0 && (
              <p className="px-4 py-4 text-xs text-center" style={{ color: '#59636F' }}>Sin existencia registrada.</p>
            )}
          </div>
        </div>

        {presentaciones.length > 0 && (
          <div>
            <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: '#59636F' }}>Presentaciones</p>
            <div className="space-y-1.5">
              {presentaciones.map(x => (
                <div key={x.id} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2" style={{ background: '#F6F2EE' }}>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold" style={{ color: '#20242A' }}>
                      {x.nombre}
                      {x.es_principal && <span className="text-xs font-normal ml-1.5" style={{ color: '#59636F' }}>· principal</span>}
                    </p>
                    {/* El tipo llega en mayúsculas ("GRANEL"); se omite si repite el nombre */}
                    <p className="text-xs" style={{ color: '#59636F' }}>
                      {etiquetaCodigo(x.tipo).toLowerCase() !== String(x.nombre).toLowerCase() && `${etiquetaCodigo(x.tipo)} · `}equivale a {cantidad(x.factor, p.unidad)}
                    </p>
                  </div>
                  {x.codigo_barras && (
                    <span className="flex items-center gap-1.5 text-xs font-mono flex-shrink-0" style={{ color: '#59636F' }}>
                      <Barcode className="w-3.5 h-3.5" style={{ color: '#59636F' }} /> {x.codigo_barras}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      <div className="px-6 py-4 flex justify-end" style={{ borderTop: '1px solid #E6DED6' }}>
        <button onClick={onClose} className="btn-primary">Cerrar</button>
      </div>
    </Modal>
  )
}

export default function Inventario() {
  const { sucursales, nombreSucursal } = useSucursales()

  const [search, setSearch] = useEstadoSesion('inventario:buscar', '')
  // La lupa de arriba manda aquí lo que se escribió
  const [parametros] = useSearchParams()
  const { ver, key } = useVer()
  const pedido = parametros.get('buscar')
  useEffect(() => { if (pedido) setSearch(pedido) }, [pedido]) // eslint-disable-line react-hooks/exhaustive-deps
  const debouncedSearch = useDebounce(search)
  const [cat, setCat] = useState('Todos')
  const [soloBajos, setSoloBajos] = useState(false)
  // Tocar una tarjeta filtra la lista y baja hasta ella.
  const verLista = (bajos) => {
    setSoloBajos(bajos)
    requestAnimationFrame(() => document.getElementById('inventario-lista')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const [sucursalId, setSucursalId] = useEstadoSesion('inventario:sucursal', '')
  // Del aviso «Ver pedidos»: lo que se dejó buscando antes los escondía
  useEffect(() => { if (ver === 'por-surtir') { setSearch(''); setSucursalId(''); setCat('Todos') } }, [ver, key]) // eslint-disable-line react-hooks/exhaustive-deps
  const [hoja, setPage] = useState(1)
  const [detalle, setDetalle] = useState(null)
  const [viewMode, setViewMode] = usePersistedState('inventario-view', 'grid')

  // La existencia cambia con cada venta, pero la base solo avisa en vivo de los pedidos de reabastecimiento.
  const { datos, cargando, error, recargar } = useConsulta(async () => {
    const filtro = { sucursalId: sucursalId || undefined }
    const [productos, existencias, limites, ordenes] = await Promise.all([
      listarProductos(), listarExistencias(filtro), listarLimites(filtro), listarOrdenesPendientes(),
    ])
    return { productos, existencias, limites, ordenes }
  }, [sucursalId], { enVivo: ['ordenes_reabastecimiento'] })

  const productos = useMemo(() => (datos ? armarInventario(datos) : []), [datos])
  const ordenes = useMemo(() => (datos?.ordenes ?? []).filter(o => !sucursalId || String(o.sucursal_id) === String(sucursalId)), [datos, sucursalId])
  const [nombreProducto, unidadProducto] = useMemo(() => {
    const porId = new Map(productos.map(p => [p.id, p]))
    return [(id) => porId.get(id)?.nombre ?? '—', (id) => porId.get(id)?.unidad]
  }, [productos])

  const categorias = useMemo(() => {
    const mapa = new Map()
    for (const p of productos) {
      const c = mapa.get(p.categoria) ?? { nombre: p.categoria, color: p.categorias?.color, count: 0, bajos: 0 }
      c.count++
      if (bajo(p)) c.bajos++
      mapa.set(p.categoria, c)
    }
    return [...mapa.values()].sort((a, b) => b.count - a.count).map((c, i) => ({ ...c, color: colorDe(c.color, i) }))
  }, [productos])
  const categoriasVistas = usePorPartes(categorias)

  const filtered = useMemo(() => {
    const q = sinAcentos(debouncedSearch.trim())
    return productos.filter(p =>
      (cat === 'Todos' || p.categoria === cat) &&
      (!soloBajos || bajo(p)) &&
      (!q || contiene(p.nombre, q) || contiene(p.clave, q))
    )
  }, [productos, debouncedSearch, cat, soloBajos])

  const bajos    = useMemo(() => productos.filter(bajo), [productos])
  const criticos = bajos.filter(p => p.nivel === NIVEL.CRITICO).length

  // Los más cerca (o más abajo) de su mínimo, como % del mínimo: sirve igual para piezas y kilos.
  // Cada producto entra con la sucursal donde peor está, para que el almacén no tape a una tienda.
  const masBajos = useMemo(() => productos
    .filter(p => p.peor)
    .map(p => ({ id: p.id, nombre: p.nombre, corto: p.nombre.length > 11 ? p.nombre.slice(0, 10).trimEnd() + '…' : p.nombre, clave: p.clave, unidad: p.unidad, ...p.peor, pct: Math.round(p.peor.existencia / p.peor.minimo * 100) }))
    .sort((a, b) => a.pct - b.pct)
    .slice(0, 10), [productos])

  const porPagina = viewMode === 'grid' ? PER_PAGE_GRID : PER_PAGE
  const page = hojaValida(hoja, filtered.length, porPagina)
  const visibles = filtered.slice((page - 1) * porPagina, page * porPagina)

  useEffect(() => { setPage(1) }, [debouncedSearch, cat, soloBajos, sucursalId, viewMode])
  useEffect(() => { if (cat !== 'Todos' && !categorias.some(c => c.nombre === cat)) setCat('Todos') }, [categorias, cat])
  useEscapeKey(() => setDetalle(null))

  const exportar = () => descargarExcel(filtered.map(p => ({
    clave: p.clave,
    nombre: p.nombre,
    categoria: p.categoria,
    unidad: p.unidad,
    existencia: p.existencia,
    minimo: p.minimo ?? '',
    maximo: p.maximo ?? '',
    estado: p.nivel.label,
    ...(sucursalId ? {} : { falta_en: faltaEn(p, nombreSucursal) }),
  })), 'inventario', 'Inventario', sucursalId ? nombreSucursal(sucursalId) : 'Todas las sucursales')

  const alcance = sucursalId ? nombreSucursal(sucursalId) : 'todas las sucursales'

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const sinDatos = datos === undefined
  const estadoKpi = cargando ? 'cargando' : sinDatos ? 'error' : null
  // Catálogo vacío no es lo mismo que una búsqueda sin coincidencias.
  // Con error se dice que no se pudo cargar; antes no salía nada debajo de "0 productos"
  const vacio = sinDatos
    ? <EmptyState error icon={Package} title="No se pudieron cargar los productos" className="col-span-full" />
    : productos.length === 0
    ? <EmptyState icon={Package} title="Sin productos" className="col-span-full" />
    : <EmptyState icon={Search} title="Sin resultados" className="col-span-full" />

  const buscando = search.trim() !== '' || soloBajos || cat !== 'Todos'

  const toolbar = (
    <div className="data-toolbar">
      <div className="data-toolbar-row">
        <div style={{ flex: 1, minWidth: 200 }}>
          <SearchInput value={search} onChange={setSearch} placeholder="Buscar por nombre o clave…" resultCount={filtered.length} />
        </div>
        {/* La sucursal cambia toda la pantalla (indicadores, gráficas y productos): va antes que la categoría */}
        <SelectorSucursal value={sucursalId} onChange={setSucursalId} sucursales={sucursales} />
        <Selector
          value={cat}
          onChange={setCat}
          opciones={[{ valor: 'Todos', texto: 'Todas las categorías' }, ...categorias.map(c => ({ valor: c.nombre, texto: c.nombre }))]}
          etiqueta="Categoría"
          icono={Tags}
        />
      </div>
      {!sinDatos && <div className="data-toolbar-footer">
        <div className="toolbar-summary">
          <span><b>{filtered.length}</b> producto{filtered.length !== 1 ? 's' : ''}</span>
          <span className="sep">·</span>
          <span>{alcance}</span>
        </div>
        <Interruptor activo={soloBajos} onChange={setSoloBajos}>
          Solo bajo mínimo <span className="interruptor-cuenta">{bajos.length}</span>
        </Interruptor>
      </div>}
    </div>
  )

  return (
    <div className="space-y-6">

      <PageHeader breadcrumb="Inventario" title="Inventario">
        <button onClick={exportar} className="btn-secondary" disabled={filtered.length === 0}>
          <Download className="w-4 h-4" aria-hidden="true" /> Exportar a Excel
        </button>
        <Segmentado
          opciones={[{ valor: 'grid', texto: 'Tarjetas', icono: LayoutGrid }, { valor: 'list', texto: 'Lista', icono: List }]}
          value={viewMode}
          onChange={setViewMode}
          etiqueta="Vista"
        />
      </PageHeader>

      {/* Lo que más se hace aquí es buscar un producto: va primero, y al buscar se quita lo demás de en medio */}
      <div className="card overflow-hidden">{toolbar}</div>

      {!buscando && <KpiBar estado={estadoKpi} items={[
        { icon: Package, label: 'Productos', value: productos.length,                          sub: `en ${plural(categorias.length, 'categoría')}`,
          onClick: () => verLista(false), ayuda: 'Ver todos los productos en la lista' },
        { icon: AlertTriangle, label: 'Bajo mínimo', value: bajos.length, alert: bajos.length > 0,     sub: bajos.length ? 'productos en alguna sucursal' : 'todo arriba del mínimo',
          onClick: bajos.length ? () => verLista(true) : undefined, ayuda: 'Ver solo los que están bajo el mínimo' },
        { icon: AlertCircle, label: 'Críticos', value: criticos, alert: criticos > 0,             sub: 'a la mitad del mínimo o menos' },
        { icon: Truck, label: 'Por reabastecer', value: ordenes.length, alert: ordenes.length > 0, sub: ordenes.length ? `pedidos en ${plural(new Set(ordenes.map(o => o.sucursal_id)).size, 'sucursal', 'sucursales')}` : 'sin pedidos pendientes' },
      ]} />}

      <AvisoError error={error} onReintentar={recargar} />

      {/* ══ Resumen visual ════════════════════════════════════════ */}
      {!buscando && productos.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* En el teléfono los nombres no caben y la lista ya empieza por lo más bajo */}
          <div className="hidden sm:block card p-5 lg:col-span-2">
            <TituloTarjeta icon={Gauge} titulo="Existencia contra el mínimo">{masBajos.length === 1 ? 'el más bajo' : `los ${masBajos.length} más bajos`} · % del mínimo de su sucursal</TituloTarjeta>
            {masBajos.length === 0 ? (
              <p className="text-xs text-center py-14" style={{ color: '#59636F' }}>No hay mínimos configurados para estas sucursales</p>
            ) : (
              <Grafica titulo="Productos más bajos, en porcentaje de su mínimo" datos={masBajos} etiqueta="nombre" valor="pct" unidad="porcentaje">
              <ResponsiveContainer width="100%" height={148}>
                <BarChart data={masBajos.map(p => ({ ...p, barra: Math.min(p.pct, 300) }))} maxBarSize={28} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#E6DED6" />
                  <XAxis dataKey="corto" interval={typeof window !== 'undefined' && window.matchMedia('(min-width: 768px)').matches ? 0 : 'preserveStartEnd'} tick={{ fontSize: 10, fill: '#59636F' }} axisLine={false} tickLine={false} minTickGap={6} />
                  <ReferenceLine y={100} stroke="#15803D" strokeDasharray="5 3" label={{ value: 'Mínimo', position: 'insideBottomLeft', fontSize: 9, fill: '#146C34', fontWeight: 700 }} />
                  <Tooltip
                    cursor={{ fill: '#FFF1E5' }}
                    content={({ active, payload }) => active && payload?.length ? (
                      <div style={{ background: '#fff', border: '1px solid #E6DED6', borderRadius: 10, padding: '6px 12px', boxShadow: '0 4px 16px rgba(180,83,9,.12)' }}>
                        <p style={{ fontSize: 11, color: '#59636F', fontWeight: 700 }}>{payload[0].payload.nombre} · {nombreSucursal(payload[0].payload.sucursal_id)}</p>
                        <p style={{ fontSize: 13, fontWeight: 800, color: tono(payload[0].payload.nivel) }}>{cantidad(payload[0].payload.existencia, payload[0].payload.unidad)} · {payload[0].payload.pct}%</p>
                        <p style={{ fontSize: 11, color: '#59636F' }}>Mínimo: {cantidad(payload[0].payload.minimo, payload[0].payload.unidad)}</p>
                      </div>
                    ) : null}
                  />
                  <Bar {...crecerBarras()} dataKey="barra" radius={[5, 5, 0, 0]} minPointSize={3}>
                    {masBajos.map(p => <Cell key={p.id} fill={tono(p.nivel)} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              </Grafica>
            )}
          </div>

          <div className="card p-5 flex flex-col gap-3">
            <TituloTarjeta icon={Package} titulo="Por categoría" className="mb-1" />
            {categoriasVistas.visibles.map(c => {
              const pct = Math.round(c.count / productos.length * 100)
              const color = c.bajos ? '#B42318' : c.color
              return <FilaDesglose key={c.nombre} etiqueta={c.nombre} cuenta={plural(c.count, 'producto')} derecha={c.bajos > 0 ? `${c.bajos} bajo mínimo` : null} tonoDerecha="#B42318" pct={pct} color={color} />
            })}
            <VerMas {...categoriasVistas.pieza} />
          </div>
        </div>
      )}

      {!buscando && <Promociones sucursalId={sucursalId} nombreSucursal={nombreSucursal} />}

      {/* ══ Pedidos de reabastecimiento ═══════════════════════════ */}
      {!buscando && ordenes.length > 0 && (
        <div className="card overflow-hidden" id="ver-por-surtir">
          <div className="section-head">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Pedidos de sucursales</strong></span>
              <span className="badge" style={{ background: 'rgba(180,35,24,.1)', color: '#B42318' }}>{ordenes.length} pedido{ordenes.length !== 1 ? 's' : ''}</span>
            </div>
            <span className="hidden sm:inline text-xs" style={{ color: '#59636F' }}>El sistema los genera solo cuando un producto baja de su mínimo</span>
          </div>
          {/* Móvil: un renglón por pedido (producto, sucursal y cantidad) en lugar de una tarjeta con etiquetas */}
          <ul className="sm:hidden lista-movil">
            {ordenes.slice(0, MAX_ORDENES).map((o, i) => (
              <li key={o.id ?? i} className="flex items-center justify-between gap-3" style={{ padding: '12px 14px' }}>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold truncate" style={{ color: '#20242A' }}>{nombreProducto(o.producto_id)}</span>
                  <span className="block text-xs truncate" style={{ color: '#59636F' }}>{nombreSucursal(o.sucursal_id)}</span>
                </span>
                <span className="text-sm font-semibold flex-shrink-0" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>
                  {o.cantidad_sugerida == null ? '—' : cantidad(o.cantidad_sugerida, unidadProducto(o.producto_id))}
                </span>
              </li>
            ))}
          </ul>
          <div className="hidden sm:block">
            <TablaGenerica
              filas={ordenes.slice(0, MAX_ORDENES)}
              primero={['sucursal_id', 'producto_id']}
              resolver={{
                sucursal_id: nombreSucursal,
                producto_id: nombreProducto,
                cantidad_sugerida: (valor, orden) => cantidad(valor, unidadProducto(orden.producto_id)),
              }}
              titulos={{ maximo: 'Máximo', minimo: 'Mínimo', existencia: 'Hay', cantidad_sugerida: 'Mandar' }}
              ocultar={['estado']} // todos son pendientes: la consulta ya filtra por estado
            />
          </div>
          {ordenes.length > MAX_ORDENES && (
            <p className="px-5 py-2.5 text-xs" style={{ color: '#59636F', borderTop: '1px solid #E6DED6' }}>
              Se muestran {MAX_ORDENES} de {ordenes.length} pedidos pendientes.
            </p>
          )}
        </div>
      )}

      {/* ══ Grid / List view ══════════════════════════════════════ */}
      <span id="inventario-lista" className="block" style={{ marginTop: 0 }} />
      {cargando ? <SkeletonCardGrid count={8} cols={4} /> : <>
      {viewMode === 'grid' && (<>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {visibles.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => setDetalle(p)}
              className={`card card-glow p-4 animate-fade-in-up cursor-pointer text-left ${accent(p)}`}
              style={{ animationDelay: `${Math.min(i * 40, 200)}ms`, fontFamily: 'inherit' }}
            >
              <div className="flex items-start justify-between mb-3">
                <IconoProducto categoria={p.categoria} nombre={p.nombre} size={28} color={esBajo(p.nivel) ? p.nivel.tono : '#59636F'} />
                {/* La tarjeta solo avisa cuando hay algo que hacer: un producto en orden no lleva etiqueta */}
                {(bajo(p) || p.nivel === NIVEL.SIN) && <Badge label={p.nivel.label} color={p.nivel.color} />}
              </div>

              <p className="font-bold text-sm mb-0.5 leading-snug" style={{ color: '#20242A' }}>{p.nombre}</p>
              <p className="text-xs font-mono mb-3" style={{ color: '#59636F' }}>{p.clave}</p>

              <div className="mb-3">
                <div className="flex justify-between text-xs mb-1 gap-2">
                  <span className="font-medium" style={{ color: '#59636F' }}>Hay</span>
                  <span className="font-bold text-right" style={{ color: tonoTotal(p) }}>
                    {cantidad(p.existencia, p.unidad)}
                    {p.minimo != null && <span className="font-normal" style={{ color: '#59636F' }}> / mín {cantidad(p.minimo)}</span>}
                  </span>
                </div>
                <div className="progress-track">
                  <div className={`progress-fill ${fill(p)}`} style={{ width: `${p.minimo ? Math.min(100, p.existencia / (p.minimo * 3) * 100) : p.existencia > 0 ? 100 : 0}%` }} />
                </div>
              </div>

              {/* La suma puede verse bien aunque una tienda esté baja: se dice cuál y cuánto tiene. */}
              {bajo(p) && p.peor && p.porSucursal.length > 1 && (
                <p className="text-xs mb-2" style={{ color: p.nivel.tono }}>
                  Bajo en <strong>{nombreSucursal(p.peor.sucursal_id)}</strong>: {cantidad(p.peor.existencia, p.unidad)} / mín {cantidad(p.peor.minimo)}
                </p>
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs" style={{ color: '#59636F' }}>{p.categoria}</span>
                {p.porSucursal.length > 1 && p.bajos > 0 && (
                  <span className="text-xs font-semibold" style={{ color: '#B42318' }}>bajo en {plural(p.bajos, 'sucursal', 'sucursales')}</span>
                )}
              </div>
            </button>
          ))}

          {filtered.length === 0 && vacio}
        </div>
        {filtered.length > porPagina && (
          <div className="card overflow-hidden">
            <Pagination total={filtered.length} page={page} perPage={porPagina} onChange={setPage} />
          </div>
        )}
      </>)}

      {/* ══ List view (table) ══════════════════════════════════════ */}
      {viewMode === 'list' && (
        <div className="card overflow-hidden">
          <div className="section-head">
            <div className="flex items-center gap-2">
              <Package className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Existencias</strong></span>
              <span style={{ fontSize: '.7rem', color: '#59636F' }}>{filtered.length} producto{filtered.length !== 1 ? 's' : ''}</span>
              {bajos.length > 0 && <span className="badge" style={{ background: 'rgba(180,35,24,.1)', color: '#B42318' }}>{bajos.length} bajo mínimo</span>}
            </div>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de productos">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Producto</th>
                  <th className="hidden md:table-cell">Categoría</th>
                  <th>Existencia</th>
                  <th className="hidden lg:table-cell">Mínimo</th>
                  <th className="hidden lg:table-cell">Máximo</th>
                  <th>Estado</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {visibles.map(p => (
                  <tr key={p.id}>
                    <td>
                      <div className="flex items-center gap-3 min-w-0">
                        <IconoProducto categoria={p.categoria} nombre={p.nombre} className="flex-shrink-0" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate" style={{ color: '#20242A' }}>{p.nombre}</p>
                          <p className="text-xs font-mono truncate" style={{ color: '#59636F' }}>{p.clave}</p>
                        </div>
                      </div>
                    </td>
                    <td className="hidden md:table-cell"><span className="text-sm" style={{ color: '#59636F' }}>{p.categoria}</span></td>
                    <td><span className="text-sm font-bold" style={{ color: tonoTotal(p) }}>{cantidad(p.existencia, p.unidad)}</span></td>
                    <td className="hidden lg:table-cell"><span className="text-xs" style={{ color: '#59636F' }}>{p.minimo == null ? '—' : cantidad(p.minimo)}</span></td>
                    <td className="hidden lg:table-cell"><span className="text-xs" style={{ color: '#59636F' }}>{p.maximo == null ? '—' : cantidad(p.maximo)}</span></td>
                    <td>
                      <Estado label={p.nivel.label} color={p.nivel.color} normal={!bajo(p) && p.nivel !== NIVEL.SIN} />
                      {p.porSucursal.length > 1 && p.bajos > 0 && (
                        <p className="text-xs mt-1" style={{ color: '#B42318' }}>en {plural(p.bajos, 'sucursal', 'sucursales')}</p>
                      )}
                    </td>
                    <td>
                      <button onClick={() => setDetalle(p)} className="action-btn" title="Ver detalle" aria-label={`Ver ${p.nombre}`}>
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filtered.length === 0 && vacio}
          <Pagination total={filtered.length} page={page} perPage={porPagina} onChange={setPage} />
        </div>
      )}
      </>}

      {detalle && <DetalleProducto producto={detalle} nombreSucursal={nombreSucursal} onClose={() => setDetalle(null)} />}
    </div>
  )
}
