import { Fragment, useState, useEffect, useMemo } from 'react'
import { ShoppingCart, Search, Eye, XCircle, Download, DollarSign, CreditCard, Smartphone, AlertTriangle, CheckCircle2, Banknote, Clock, CalendarDays, Wallet, Info, ChevronRight, ReceiptText, Printer } from 'lucide-react'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { descargarExcel } from '../utils/excel'
import Modal from '../components/Modal'
import SortTh from '../components/SortTh'
import { SkeletonTableRows, SkeletonLine } from '../components/Skeleton'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import Pagination from '../components/Pagination'
import SearchInput from '../components/SearchInput'
import PageHeader from '../components/PageHeader'
import FilaDesglose from '../components/FilaDesglose'
import TituloTarjeta from '../components/TituloTarjeta'
import KpiBar from '../components/KpiBar'
import EmptyState from '../components/EmptyState'
import AlertBanner from '../components/AlertBanner'
import AvisoError from '../components/AvisoError'
import EnVivo from '../components/EnVivo'
import SelectorSucursal from '../components/SelectorSucursal'
import FiltroPeriodo from '../components/FiltroPeriodo'
import Segmentado from '../components/Segmentado'
import ChartTooltip from '../components/ChartTooltip'
import { useSort } from '../hooks/useSort'
import { usePersistedState } from '../hooks/usePersistedState'
import { useDebounce } from '../hooks/useDebounce'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useConsulta } from '../hooks/useConsulta'
import { usePeriodo } from '../hooks/usePeriodo'
import { useSucursales } from '../hooks/useSucursales'
import { listarVentas, listarDevoluciones, obtenerTicket } from '../api/ventas'
import {
  resumenVentas, devueltoPorVenta, ventasPorDia, ventasPorHora, pagosPorMetodo, metodoDeVenta,
  etiquetaEstado, colorEstado, etiquetaMetodo, colorMetodo, esCancelada, esCompletada, hojaValida, soloLoCargado, notaIncompleto,
} from '../lib/calculos'
import { pesos, pesosEje, plural, cantidad, fecha, hora, fechaHora, diaCorto, rangoCorto, fmtDec, sinAcentos, contiene } from '../utils/fmt'
import Grafica from '../components/Grafica'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import Logo from '../components/Logo'

const PER_PAGE = 10
const metodoIcon = { Efectivo: DollarSign, Tarjeta: CreditCard, Transferencia: Smartphone, Mixto: Wallet }

const rowStyle = (venta) =>
  esCancelada(venta) ? { background: 'rgba(180,35,24,.04)', borderLeft: '3px solid rgba(180,35,24,.4)' } : {}

const ordenar = {
  total_centavos: (a, b) => a.total_centavos - b.total_centavos,
}

/* ── Ticket: los renglones se piden al abrirlo ─────────────── */
function Ticket({ venta, onClose }) {
  const { datos: ticket, cargando, error, recargar } = useConsulta(() => obtenerTicket(venta.id), [venta.id])
  const cancelada = esCancelada(venta)
  const renglones = [...(ticket?.venta_detalle ?? [])].sort((a, b) => a.renglon - b.renglon)

  return (
    <Modal
      id="ticket-print-area"
      maxWidth="sm"
      onClose={onClose}
      header={
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold" style={{ color: '#20242A' }}>{venta.folio}</h3>
            {!esCompletada(venta) && <Badge label={etiquetaEstado(venta.estado)} color={colorEstado(venta.estado)} />}
          </div>
          <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>{fechaHora(venta.fecha)}</p>
        </div>
      }
    >
      <div className="p-0">
        {/* Receipt header */}
        <div className="px-6 pt-6 pb-5 text-center" style={{ borderBottom: '2px dashed #E6DED6' }}>
          <Logo size={44} className="mx-auto mb-3" style={{ display: 'block' }} />
          <p className="font-bold text-sm" style={{ color: '#20242A' }}>{venta.sucursal}</p>
          <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>Atendió: {venta.cajeroNombre}</p>
        </div>

        {cancelada && (
          <div className="mx-6 mt-4 flex items-center gap-2.5 rounded-xl px-3 py-2.5" style={{ background: 'rgba(180,35,24,.08)', border: '1px solid rgba(180,35,24,.25)' }}>
            <XCircle className="w-4 h-4 flex-shrink-0" style={{ color: '#B42318' }} />
            <p className="text-xs font-semibold" style={{ color: '#B42318' }}>Esta venta fue cancelada y no cuenta en los totales</p>
          </div>
        )}

        {/* Renglones */}
        <div className="px-6 py-4 space-y-2.5" style={{ borderBottom: '2px dashed #E6DED6' }}>
          {cargando && <><SkeletonLine h="h-3" /><SkeletonLine w="w-2/3" h="h-3" /><SkeletonLine h="h-3" /></>}
          <AvisoError error={error} onReintentar={recargar} />
          {renglones.map(r => (
            <div key={r.renglon} className="flex justify-between items-start gap-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{r.descripcion}</p>
                <p className="text-xs" style={{ color: '#59636F' }}>{cantidad(r.cantidad, r.unidad)} × {pesos(r.precio_unitario_centavos)}</p>
              </div>
              <span className="text-sm font-semibold flex-shrink-0" style={{ color: '#59636F' }}>{pesos(r.importe_centavos)}</span>
            </div>
          ))}
          {ticket && renglones.length === 0 && (
            <p className="text-xs text-center" style={{ color: '#59636F' }}>Este ticket no tiene renglones.</p>
          )}
        </div>

        {/* Pagos */}
        <div className="px-6 py-4 space-y-2" style={{ borderBottom: '2px dashed #E6DED6' }}>
          {(venta.venta_pagos ?? []).map((p, i) => (
            <div key={`${p.metodo}-${i}`} className="flex justify-between items-center">
              <span className="text-xs font-medium" style={{ color: '#59636F' }}>Pago · {etiquetaMetodo(p.metodo)}</span>
              <span className="text-sm font-semibold" style={{ color: '#59636F' }}>{pesos(p.monto_centavos)}</span>
            </div>
          ))}
        </div>

        {/* Total */}
        <div className="px-6 py-5 text-center">
          <p className="text-xs font-semibold mb-2" style={{ color: cancelada ? '#B42318' : '#B45309' }}>
            Total de venta
          </p>
          <p className="text-4xl font-bold" style={{ color: cancelada ? '#B42318' : '#B45309' }}>
            {pesos(venta.total_centavos)}
          </p>
          {esCompletada(venta) && (
            <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold" style={{ background: 'rgba(21,128,61,.1)', color: '#146C34' }}>
              <CheckCircle2 className="w-3.5 h-3.5" /> Pago recibido
            </div>
          )}
          {venta.devuelto > 0 && <p className="text-sm font-semibold mt-3" style={{ color: '#8A5100' }}>Se le devolvieron {pesos(venta.devuelto)}</p>}
        </div>
      </div>
      <div className="px-6 py-4 flex justify-between gap-3 no-imprimir" style={{ borderTop: '1px solid #E6DED6' }}>
        <button className="btn-secondary flex items-center gap-2" onClick={() => window.print()}>
          <Printer className="w-4 h-4" aria-hidden="true" /> Imprimir ticket
        </button>
        <button onClick={onClose} className="btn-primary">Cerrar</button>
      </div>
    </Modal>
  )
}

export default function Ventas() {
  const { sucursales, nombreCorto } = useSucursales()

  const [search, setSearch] = usePersistedState('ventas-search', '')
  const debouncedSearch = useDebounce(search)
  const [filterEstado, setFilterEstado] = useState('Todas')
  // Tocar «Canceladas» (tarjeta o aviso) deja solo esas en la lista y baja hasta ella.
  const verCanceladas = () => {
    setFilterEstado('CANCELADA')
    requestAnimationFrame(() => document.getElementById('ventas-lista')?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }
  const periodo = usePeriodo('hoy', 'ventas')
  const { dateFrom, dateTo, desde, hasta } = periodo
  const [sucursalId, setSucursalId] = useEstadoSesion('ventas:sucursal', '')
  const [hoja, setPage] = useState(1)
  const [ticket, setTicket] = useState(null)
  const [expandedId, setExpandedId] = useState(null)
  const { sortKey, sortDir, handleSort } = useSort('fecha', 'desc')

  const { datos, cargando, error, actualizando, recargar } = useConsulta(
    async () => {
      const filtro = { desde, hasta, sucursalId: sucursalId || undefined }
      const [lista, devoluciones] = await Promise.all([listarVentas(filtro), listarDevoluciones(filtro)])
      return { ...lista, devoluciones }
    },
    [desde, hasta, sucursalId],
    { enVivo: ['ventas'] },
  )

  // Si no cupieron todas, no se restan devoluciones de ventas que no están ni se pintan días a medias
  const { primerDia, devoluciones } = useMemo(() => soloLoCargado(datos, datos?.devoluciones, dateFrom), [datos, dateFrom])
  const ventas = useMemo(() => {
    const devuelto = devueltoPorVenta(devoluciones)
    return (datos?.filas ?? []).map(v => ({
    ...v,
    devuelto: devuelto.get(v.id) ?? 0,
    sucursal: nombreCorto(v.sucursal_id),
    cajeroNombre: v.cajero?.nombre_completo ?? '—',
    metodo: metodoDeVenta(v),
    }))
  }, [datos, devoluciones, nombreCorto])

  // La opción elegida se queda aunque el periodo no tenga ninguna: antes «Canceladas» se quitaba sola
  const estados = useMemo(
    () => [...new Set(['Todas', ...ventas.map(v => v.estado), filterEstado])],
    [ventas, filterEstado],
  )

  const filtered = useMemo(() => {
    const q = sinAcentos(debouncedSearch.trim())
    return ventas.filter(v =>
      (filterEstado === 'Todas' || v.estado === filterEstado) &&
      (!q || contiene(v.folio, q) || contiene(v.cajeroNombre, q) || contiene(v.sucursal, q))
    )
  }, [ventas, debouncedSearch, filterEstado])

  const sorted = useMemo(() => {
    const mult = sortDir === 'asc' ? 1 : -1
    const comparar = ordenar[sortKey] ?? ((a, b) => String(a[sortKey]).localeCompare(String(b[sortKey]), 'es'))
    return [...filtered].sort((a, b) => mult * comparar(a, b))
  }, [filtered, sortKey, sortDir])

  const page = hojaValida(hoja, sorted.length, PER_PAGE)
  const paginated = useMemo(() => sorted.slice((page - 1) * PER_PAGE, page * PER_PAGE), [sorted, page])

  // Los totales salen de todas las ventas del periodo; las canceladas no suman.
  const resumen   = useMemo(() => resumenVentas(ventas, devoluciones), [ventas, devoluciones])
  const filtrado  = useMemo(() => resumenVentas(filtered), [filtered])
  const metodos   = useMemo(() => pagosPorMetodo(ventas), [ventas])
  const canceladas = useMemo(() => ventas.filter(esCancelada), [ventas])
  // Para las notas de los indicadores: en cuántas sucursales hubo venta y el ticket más alto
  const notas = useMemo(() => {
    const completadas = ventas.filter(esCompletada)
    return {
      sucursales: new Set(completadas.map(v => v.sucursal_id)).size,
      maximo: completadas.reduce((m, v) => Math.max(m, v.total_centavos), 0),
    }
  }, [ventas])
  const unSoloDia = dateFrom === dateTo
  const tendencia = useMemo(
    () => unSoloDia ? ventasPorHora(ventas, devoluciones) : ventasPorDia(ventas, primerDia, dateTo, devoluciones),
    [ventas, devoluciones, unSoloDia, primerDia, dateTo],
  )
  const cobrado = metodos.reduce((s, m) => s + m.centavos, 0)

  useEffect(() => { setPage(1); setExpandedId(null) }, [debouncedSearch, filterEstado, sortKey, sortDir, desde, hasta, sucursalId])
  useEscapeKey(() => { setTicket(null); setExpandedId(null) })

  const exportar = () => descargarExcel(sorted.map(v => ({
    folio: v.folio,
    fecha: new Date(v.fecha),
    sucursal: v.sucursal,
    cajero: v.cajeroNombre,
    pago: v.metodo,
    total: (v.total_centavos / 100).toFixed(2),
    devuelto: (v.devuelto / 100).toFixed(2),
    estado: etiquetaEstado(v.estado),
  })), `ventas_${dateFrom}_${dateTo}`, 'Ventas', rangoCorto(dateFrom, dateTo) + notaIncompleto(datos))

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const sinDatos = datos === undefined
  const estadoKpi = cargando ? 'cargando' : sinDatos ? 'error' : null

  return (
    <div className="space-y-6">

      <PageHeader breadcrumb="Ventas" title="Ventas"
        estado={<EnVivo actualizando={actualizando} error={error} />}>
        <button onClick={exportar} className="btn-secondary" disabled={sorted.length === 0}>
          <Download className="w-4 h-4" aria-hidden="true" /> Exportar a Excel
        </button>
      </PageHeader>

      {/* ══ Filtros: cambian los totales, las gráficas y la tabla ═══ */}
      <div className="barra-filtros">
        <FiltroPeriodo periodo={periodo} />
        <SelectorSucursal value={sucursalId} onChange={setSucursalId} sucursales={sucursales} soloTiendas />
      </div>

      <KpiBar estado={estadoKpi} items={[
        { icon: Banknote, label: 'Total vendido',   value: pesos(resumen.vendido),        sub: resumen.devuelto ? `ya sin ${pesos(resumen.devuelto)} de devoluciones` : 'sin contar canceladas' },
        { icon: ShoppingCart, label: 'Tickets', value: resumen.completadas,           sub: notas.sucursales ? `en ${plural(notas.sucursales, 'sucursal', 'sucursales')}` : 'ninguno en el periodo' },
        { icon: Wallet, label: 'Ticket promedio', value: pesos(resumen.ticketPromedio), sub: notas.maximo ? `el más alto, ${pesos(notas.maximo)}` : ' ' },
        { icon: XCircle, label: 'Canceladas', value: resumen.canceladas,            sub: resumen.canceladas ? pesos(resumen.cancelado) : 'sin cancelaciones', alert: resumen.canceladas > 0,
          onClick: resumen.canceladas ? verCanceladas : undefined, ayuda: 'Ver solo las canceladas en la lista' },
      ]} />

      <AvisoError error={error} onReintentar={recargar} />

      {datos?.truncado && (
        <div className="flex items-center gap-2.5 rounded-2xl px-4 py-3" style={{ background: '#FFF1E5', border: '1px solid #F2C7A1' }}>
          <Info className="w-4 h-4 flex-shrink-0" style={{ color: '#B45309' }} />
          <p className="text-xs font-semibold" style={{ color: '#B45309' }}>
            El periodo tiene {datos.total.toLocaleString('es-MX')} ventas y se cargaron las {ventas.length.toLocaleString('es-MX')} más recientes: los totales son parciales. Acorta el rango o elige una sucursal.
          </p>
        </div>
      )}

      {/* ══ Resumen visual — solo desktop ══════════════════════════ */}
      {/* Sin ventas en el periodo las dos gráficas solo repetirían "sin ventas": basta el aviso de la tabla */}
      {!sinDatos && ventas.length > 0 && <div className="hidden lg:grid lg:grid-cols-5 gap-5">
        <div className="card p-5 lg:col-span-3">
          <TituloTarjeta icon={unSoloDia ? Clock : CalendarDays} titulo={unSoloDia ? 'Ventas por hora' : 'Ventas por día'}>solo completadas</TituloTarjeta>
          {tendencia.length === 0 ? (
            <p className="text-xs text-center py-14" style={{ color: '#59636F' }}>Sin ventas completadas en este periodo</p>
          ) : (
            <Grafica titulo={unSoloDia ? 'Ventas por hora' : 'Ventas por día'} datos={tendencia} etiqueta="etiqueta" valor="total">
            <ResponsiveContainer width="100%" height={160}>
              <BarChart data={tendencia} maxBarSize={28} margin={{ top: 4, right: 4, left: 0, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="#E6DED6" />
                <XAxis dataKey="etiqueta" tick={{ fontSize: 11, fill: '#59636F' }} axisLine={false} tickLine={false} minTickGap={12} />
                {/* Eje con montos para leer la gráfica sin pasar el ratón */}
                <YAxis tick={{ fontSize: 10, fill: '#59636F' }} axisLine={false} tickLine={false} width={46} tickCount={4} tickFormatter={pesosEje} />
                <Tooltip cursor={{ fill: '#FFF1E5' }} content={props => <ChartTooltip {...props} format={fmtDec} />} />
                <Bar dataKey="total" radius={[5, 5, 0, 0]} fill="#B45309" />
              </BarChart>
            </ResponsiveContainer>
            </Grafica>
          )}
        </div>

        <div className="card p-5 flex flex-col lg:col-span-2">
          <TituloTarjeta icon={Wallet} titulo="Por método de pago" />
          <div className="flex flex-col gap-3 flex-1 justify-center">
            {metodos.map(m => {
              const pct = cobrado ? Math.round(m.centavos / cobrado * 100) : 0
              return <FilaDesglose key={m.metodo} etiqueta={etiquetaMetodo(m.metodo)} cuenta={plural(m.pagos, 'pago')} derecha={`${pesos(m.centavos)} · ${pct}%`} pct={pct} color={colorMetodo(m.metodo)} />
            })}
            {metodos.length === 0 && <p className="text-xs text-center" style={{ color: '#59636F' }}>Sin pagos en este periodo</p>}
          </div>
          <div className="mt-4 pt-4 flex items-center justify-between" style={{ borderTop: '1px solid #E6DED6' }}>
            <span className="text-xs" style={{ color: '#59636F' }}>Total cobrado</span>
            <span className="text-sm font-bold" style={{ color: '#20242A' }}>{pesos(cobrado)}</span>
          </div>
        </div>
      </div>}

      {/* ══ Alerta de cancelaciones ══════════════════════════════ */}
      {canceladas.length > 0 && (
        <AlertBanner
          icon={AlertTriangle}
          title={`${canceladas.length} venta${canceladas.length > 1 ? 's' : ''} cancelada${canceladas.length > 1 ? 's' : ''} en el periodo`}
          subtitle={canceladas.slice(0, 4).map(v => `${v.folio} · ${pesos(v.total_centavos)}`).join('  ·  ') + (canceladas.length > 4 ? `  ·  y ${canceladas.length - 4} más` : '')}
          accion={{ texto: 'Ver canceladas', onClick: verCanceladas }}
        />
      )}

      {/* ══ Data Section ══════════════════════════════════════════ */}
      {cargando ? <SkeletonTableRows /> : <div className="card overflow-hidden" id="ventas-lista">

        {/* Toolbar */}
        <div className="data-toolbar">
          <div className="data-toolbar-row">
            <div style={{ flex: 1, minWidth: 200 }}>
              <SearchInput
                value={search}
                onChange={setSearch}
                placeholder="Buscar por folio, cajero, sucursal…"
                resultCount={filtered.length}
              />
            </div>
            {/* Con un solo estado en el periodo (todas completadas) el filtro no separa nada */}
            {(estados.length > 2 || filterEstado !== 'Todas') && (
              <Segmentado
                opciones={estados.map(s => ({ valor: s, texto: s === 'Todas' ? s : etiquetaEstado(s) }))}
                value={filterEstado}
                onChange={setFilterEstado}
                etiqueta="Estado de la venta"
              />
            )}
          </div>
          <div className="data-toolbar-footer">
            {!sinDatos && <div className="toolbar-summary">
              <span><b>{filtered.length}</b> venta{filtered.length !== 1 ? 's' : ''}</span>
              <span className="sep">·</span>
              {filtrado.completadas > 0 && <span>Suma de tickets: <b>{pesos(filtrado.bruto)}</b></span>}
              {filtrado.completadas > 0 && filtrado.canceladas > 0 && <span className="sep">·</span>}
              {filtrado.canceladas > 0 && <span style={{ color: '#B42318' }}>Cancelado: <b>{pesos(filtrado.cancelado)}</b></span>}
            </div>}
          </div>
        </div>

        {/* Section head */}
        <div className="section-head">
          <div className="flex items-center gap-2">
            <ReceiptText className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
            <span className="section-head-text"><strong>Transacciones</strong></span>
            {canceladas.length > 0 && <span className="badge" style={{ background: 'rgba(180,35,24,.1)', color: '#B42318' }}>{canceladas.length} cancelada{canceladas.length !== 1 ? 's' : ''}</span>}
          </div>
        </div>

        {/* Móvil: una tarjeta compacta por venta; al tocarla se abre el ticket */}
        <ul className="sm:hidden lista-movil">
          {paginated.map(v => {
            const MIcon = metodoIcon[v.metodo] || DollarSign
            const cancelada = esCancelada(v)
            return (
              <li key={v.id}>
                <button type="button" onClick={() => setTicket(v)} className="lista-movil-fila" style={rowStyle(v)} aria-label={`Ver ticket ${v.folio}`}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="folio">{v.folio}</span>
                    <span className="text-base font-bold flex-shrink-0" style={{ color: cancelada ? '#B42318' : '#20242A', textDecoration: cancelada ? 'line-through' : 'none' }}>
                      {pesos(v.total_centavos)}
                    </span>
                  </span>
                  <span className="flex items-center justify-between gap-3 mt-2">
                    <span className="text-xs truncate" style={{ color: '#59636F' }}>
                      <b style={{ color: '#20242A' }}>{unSoloDia ? hora(v.fecha) : `${diaCorto(v.fecha)} ${hora(v.fecha)}`}</b> · {v.sucursal} · {v.cajeroNombre}
                    </span>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#CFC5BB' }} />
                  </span>
                  <span className="flex items-center justify-between gap-3 mt-2">
                    <span className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#59636F' }}>
                      <MIcon className="w-3.5 h-3.5" style={{ color: '#59636F' }} aria-hidden="true" /> {v.metodo}
                    </span>
                    {!esCompletada(v) && <Badge label={etiquetaEstado(v.estado)} color={colorEstado(v.estado)} />}
                    {v.devuelto > 0 && <Badge label={`Devuelto ${pesos(v.devuelto)}`} color="amber" />}
                  </span>
                </button>
              </li>
            )
          })}
        </ul>

        {/* Table */}
        <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de ventas">
          <table className="table-modern">
            <thead>
              <tr>
                <SortTh col="folio" label="Folio" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                <SortTh col="fecha" label="Fecha" className="hidden sm:table-cell" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                <SortTh col="sucursal" label="Sucursal" className="hidden md:table-cell" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                <SortTh col="cajeroNombre" label="Cajero" className="hidden lg:table-cell" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                <th className="hidden lg:table-cell">Pago</th>
                <SortTh col="total_centavos" label="Total" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                <SortTh col="estado" label="Estado" sortKey={sortKey} sortDir={sortDir} onSort={handleSort} />
                <th>Ticket</th>
              </tr>
            </thead>
            <tbody>
              {paginated.map(v => {
                const MIcon = metodoIcon[v.metodo] || DollarSign
                const isExpanded = expandedId === v.id
                const cancelada = esCancelada(v)
                return (
                  <Fragment key={v.id}>
                    <tr
                      className="cursor-pointer"
                      style={{ ...rowStyle(v), ...(isExpanded ? { background: '#FFF1E5' } : {}) }}
                      onClick={() => setExpandedId(isExpanded ? null : v.id)}
                    >
                      <td>
                        <div className="flex items-center gap-1.5">
                          <ChevronRight
                            className="w-4 h-4 flex-shrink-0 transition-transform duration-200"
                            style={{ color: isExpanded ? '#B45309' : '#6B7480', transform: isExpanded ? 'rotate(90deg)' : 'none' }}
                            aria-hidden="true"
                          />
                          <span className="folio">{v.folio}</span>
                        </div>
                      </td>
                      <td className="hidden sm:table-cell whitespace-nowrap">
                        <p className="text-xs font-medium" style={{ color: '#20242A' }}>{hora(v.fecha)}</p>
                        <p className="text-xs" style={{ color: '#59636F' }}>{fecha(v.fecha)}</p>
                      </td>
                      <td className="hidden md:table-cell">
                        <span className="text-sm font-medium" style={{ color: '#20242A' }}>{v.sucursal}</span>
                      </td>
                      <td className="hidden lg:table-cell">
                        <span className="text-sm" style={{ color: '#59636F' }}>{v.cajeroNombre}</span>
                      </td>
                      <td className="hidden lg:table-cell">
                        <div className="flex items-center gap-1.5">
                          <MIcon className="w-3.5 h-3.5" style={{ color: '#59636F' }} aria-hidden="true" />
                          <span className="text-sm" style={{ color: '#59636F' }}>{v.metodo}</span>
                        </div>
                      </td>
                      <td>
                        {/* Cancelada: tachada, como en el panel y en el teléfono (antes llevaba una flechita) */}
                        <span className="text-sm font-bold" style={{ color: cancelada ? '#B42318' : '#20242A', textDecoration: cancelada ? 'line-through' : 'none' }}>
                          {pesos(v.total_centavos)}
                        </span>
                      </td>
                      <td>{v.devuelto > 0
                        ? <Badge label={`Devuelto ${pesos(v.devuelto)}`} color="amber" />
                        : <Estado label={etiquetaEstado(v.estado)} color={colorEstado(v.estado)} normal={esCompletada(v)} />}</td>
                      <td onClick={e => e.stopPropagation()}>
                        <button onClick={() => setTicket(v)} className="action-btn" title="Ver ticket completo" aria-label={`Ver ticket ${v.folio}`}>
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                    {isExpanded && (
                      <tr style={{ background: '#FFF1E5' }}>
                        <td colSpan={8} className="px-6 py-3">
                          <div className="flex flex-wrap items-center gap-4">
                            {[
                              ['Fecha', fechaHora(v.fecha)],
                              ['Sucursal', v.sucursal],
                              ['Cajero', v.cajeroNombre],
                              ...(v.venta_pagos ?? []).map(p => [etiquetaMetodo(p.metodo), pesos(p.monto_centavos)]),
                            ].map(([k, valor], i) => (
                              <div key={`${k}-${i}`} className="flex items-center gap-1.5">
                                <span className="text-xs font-semibold" style={{ color: '#59636F' }}>{k}</span>
                                <span className="text-xs font-semibold" style={{ color: '#20242A' }}>{valor}</span>
                              </div>
                            ))}
                            <button
                              className="ml-auto text-xs font-semibold px-3 py-1 rounded-lg transition-colors"
                              style={{ color: '#B45309', background: 'rgba(180,83,9,.1)' }}
                              onClick={() => { setTicket(v); setExpandedId(null) }}
                            >
                              Ver ticket completo →
                            </button>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
        {filtered.length === 0 && (sinDatos
          ? <EmptyState icon={ReceiptText} title="No se pudieron cargar las ventas" />
          : <EmptyState
              icon={ventas.length === 0 ? ReceiptText : Search}
              title={ventas.length === 0 ? 'Sin ventas en este periodo' : 'Sin resultados'}
            />
        )}

        <Pagination total={sorted.length} page={page} perPage={PER_PAGE} onChange={setPage} />
      </div>}

      {ticket && <Ticket key={ticket.id} venta={ticket} onClose={() => setTicket(null)} />}
    </div>
  )
}
