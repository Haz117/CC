import { useContext, useMemo } from 'react'
import AvisoPrimerosPasos from '../components/AvisoPrimerosPasos'
import { useNavigate } from 'react-router-dom'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Banknote, Truck, CalendarDays, Receipt, Monitor, Target, XCircle, Navigation, AlertTriangle, ChevronRight } from 'lucide-react'
import ChartTooltip from '../components/ChartTooltip'
import AvisoError from '../components/AvisoError'
import EnVivo from '../components/EnVivo'
import { SkeletonLine } from '../components/Skeleton'
import { useConsulta } from '../hooks/useConsulta'
import { AvisosContexto } from '../hooks/useAvisos'
import { usePorPartes } from '../hooks/usePorPartes'
import VerMas from '../components/VerMas'
import { useEnfocarTitulo } from '../hooks/useEnfocarTitulo'
import { useSucursales } from '../hooks/useSucursales'
import { listarVentasDelMes, listarUltimasVentas, listarDevoluciones } from '../api/ventas'
import { listarTurnosAbiertos } from '../api/cajas'
import { listarOrdenesPendientes } from '../api/inventario'
import { listarMetas } from '../api/organizacion'
import { listarJornadas } from '../api/rutas'
import { destinoDe, resumenVentas, ventasPorDia, ventasPorSucursal, sumarPorDia, sumarPorSucursal, esCancelada, resumenJornadas } from '../lib/calculos'
import { pesos, pesosCorto, pesosEje, plural, hora, fmtDec, inicioDelDia, inicioDelMes, sumarDias, diaLargo, diaCorto, mesNombre, diaLocal, deCuando } from '../utils/fmt'
import Grafica from '../components/Grafica'
import Cifra from '../components/Cifra'
import { crecerBarras } from '../lib/cifras'

const UN_DIA = 24 * 60 * 60 * 1000

const enlace = { fontSize: '0.8125rem', fontWeight: 600, color: '#B45309', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0, padding: '2px 0' }
const tarjeta = { display: 'flex', flexDirection: 'column', minWidth: 0 }
const filaLista = { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 6px', borderRadius: 10 }

// Encabezado de cada tarjeta: ícono, título, una nota opcional y, a la derecha, el enlace a su pantalla.
// Las cuatro tarjetas usan el mismo; antes cada una tenía su propio botón (con borde, ancho o de texto).
function Encabezado({ icon: Icon, titulo, nota, accion, onAccion }) {
  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 12 }}>
      <div style={{ minWidth: 0 }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9375rem', fontWeight: 600, color: '#20242A' }}>
          <Icon size={16} color="#59636F" strokeWidth={2.1} aria-hidden="true" style={{ flexShrink: 0 }} />
          {titulo}
        </h2>
        {nota && <p style={{ fontSize: '0.75rem', color: '#59636F', marginTop: 3 }}>{nota}</p>}
      </div>
      {accion && <button onClick={onAccion} style={enlace} className="accion-tactil">{accion}</button>}
    </div>
  )
}

function Vacio({ children }) {
  return <p style={{ fontSize: '0.75rem', color: '#59636F', padding: '18px 6px', textAlign: 'center' }}>{children}</p>
}

/* ════════════════════════════════════════════════════════════
   DASHBOARD
════════════════════════════════════════════════════════════ */
export default function Dashboard() {
  const navigate = useNavigate()
  const { nombreCorto } = useSucursales()

  // Una sola consulta de ventas cubre hoy, los últimos 7 días y el mes en curso.
  const hoy      = inicioDelDia()
  const hoyISO   = hoy.toISOString()
  const hace7    = sumarDias(hoy, -6)
  const mesISO   = inicioDelMes(hoy).toISOString()
  const desdeISO = hace7.toISOString() < mesISO ? hace7.toISOString() : mesISO

  const { datos, cargando, error, recargar } = useConsulta(async () => {
    const [ventas, devoluciones, ultimas, abiertas, metas, ordenes] = await Promise.all([
      listarVentasDelMes({ desde: desdeISO }),
      listarDevoluciones({ desde: desdeISO }),
      listarUltimasVentas({ desde: hoyISO, limite: 7 }),
      listarTurnosAbiertos(),
      listarMetas(),
      listarOrdenesPendientes(),
    ])
    return { ventas, devoluciones, ultimas, abiertas, metas, ordenes }
  }, [desdeISO, hoyISO], { enVivo: ['ventas', 'turnos_caja', 'ordenes_reabastecimiento'] })

  // Los camiones van aparte: mientras la base no tenga las tablas de ruta, su error no tumba el panel.
  // "Ventas hoy" es de las cajas (`ventas`); lo de ruta vive en `ruta_ventas`, que no baja a las cajas.
  const ruta = useConsulta(
    () => listarJornadas({ desde: hoyISO, hasta: sumarDias(new Date(hoyISO), 1).toISOString() }),
    [hoyISO],
    { enVivo: ['ruta_envios'] },
  )
  // Los mismos avisos de la campana, sin los que solo informan («5 cajas abiertas»)
  const pendientes = useContext(AvisosContexto).lista.filter(a => !a.dato)

  const rRuta = useMemo(() => {
    const jornadas = ruta.datos ?? []
    return { ahora: resumenJornadas(jornadas), hoy: resumenJornadas(jornadas.filter(j => j.salida >= hoyISO)) }
  }, [ruta.datos, hoyISO])

  const r = useMemo(() => {
    // La base escribe la medianoche sin milésimas y aquí las lleva: se igualan para que la venta de las 00:00:00 cuente hoy
    const filas = (datos?.ventas.filas ?? []).map(v => ({ ...v, fecha: new Date(v.fecha).toISOString() }))
    // Si no cupieron todas las ventas, tampoco se restan las devoluciones de los días que faltan
    const primera = datos?.ventas.truncado ? filas.reduce((min, v) => (!min || v.fecha < min ? v.fecha : min), null) : null
    const devs = (datos?.devoluciones ?? []).map(d => ({ ...d, fecha: new Date(d.fecha).toISOString() })).filter(d => !primera || d.fecha >= primera)
    const inicioHoy = new Date(hoyISO)
    // Para comparar parejo: lo vendido ayer hasta esta misma hora
    const ayerISO  = sumarDias(inicioHoy, -1).toISOString()
    const corteISO = new Date(Date.now() - UN_DIA).toISOString()
    const ayer = resumenVentas(filas.filter(v => v.fecha >= ayerISO && v.fecha < corteISO), devs.filter(d => d.fecha >= ayerISO && d.fecha < corteISO))
    const hoyR = resumenVentas(filas.filter(v => v.fecha >= hoyISO), devs.filter(d => d.fecha >= hoyISO))

    const porDia = datos?.ventas.porDia
    const delMes = porDia ? sumarPorSucursal(porDia, diaLocal(mesISO)) : ventasPorSucursal(filas.filter(v => v.fecha >= mesISO), devs.filter(d => d.fecha >= mesISO))
    const mesVendido = [...delMes.values()].reduce((s, x) => s + x.centavos, 0)
    const mesMeta = (datos?.metas ?? []).reduce((s, m) => s + (m.meta_centavos ?? 0), 0)
    const metas = (datos?.metas ?? [])
      .map(m => {
        const vendido = delMes.get(m.sucursal_id)?.centavos ?? 0
        return { id: m.sucursal_id, vendido, meta: m.meta_centavos, avance: m.meta_centavos ? Math.round(vendido / m.meta_centavos * 100) : 0 }
      })
      .sort((a, b) => a.avance - b.avance) // primero la que va más atrasada

    return {
      desdeDia: porDia ? null : primera,
      hoy: hoyR,
      delta: ayer.vendido && !(primera > ayerISO) ? Math.round((hoyR.vendido - ayer.vendido) / ayer.vendido * 100) : null,
      semana: porDia ? sumarPorDia(porDia, sumarDias(inicioHoy, -6), inicioHoy) : ventasPorDia(filas, sumarDias(inicioHoy, -6), inicioHoy, devs),
      mesVendido, mesMeta, metas,
    }
  }, [datos, hoyISO, mesISO])

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const sinDatos = datos === undefined
  const metasVistas = usePorPartes(r.metas)
  const abiertas = datos?.abiertas ?? []
  const ordenes  = datos?.ordenes ?? []
  const ultimas  = datos?.ultimas ?? []
  const esperado = hoy.getDate() / new Date(hoy.getFullYear(), hoy.getMonth() + 1, 0).getDate() * 100

  const titulo = useEnfocarTitulo()
  const ir = (path) => () => navigate(path)

  // La nota de cada indicador lleva un dato, no repite la etiqueta
  const primeraAbierta = abiertas.reduce((min, t) => (!min || t.abierto_en < min ? t.abierto_en : min), null)
  const sucursalesPorSurtir = new Set(ordenes.map(o => o.sucursal_id)).size
  const kpis = [
    { Icon: Banknote, label: `Ventas de ${mesNombre(hoy)}`, value: pesosCorto(r.mesVendido),
      sub: r.desdeDia ? `solo desde el ${diaCorto(r.desdeDia)}: son demasiadas ventas`
        : r.mesMeta ? `meta ${pesosCorto(r.mesMeta)} · ${Math.round(r.mesVendido / r.mesMeta * 100)}%` : 'sin meta este mes',
      iconColor: '#59636F', path: '/ventas' },
    { Icon: Receipt,  label: 'Tickets hoy',    value: r.hoy.completadas,         sub: r.hoy.completadas ? `promedio ${pesos(r.hoy.ticketPromedio)}` : 'aún sin ventas', iconColor: '#59636F', path: '/ventas' },
    { Icon: Monitor,  label: 'Cajas abiertas', value: abiertas.length,           sub: primeraAbierta ? `la primera desde ${deCuando(primeraAbierta)}` : 'ninguna en este momento', iconColor: '#146C34', path: '/cajas' },
    { Icon: Navigation, label: 'En ruta hoy',
      value: ruta.datos ? pesosCorto(rRuta.hoy.vendido) : '—',
      sub: ruta.error ? 'no disponible' : ruta.datos ? `${plural(rRuta.ahora.enRuta, 'camión', 'camiones')} en ruta` : ' ',
      iconColor: '#B45309', path: '/rutas' },
    // Son pedidos, no productos: en Inventario "Bajo mínimo" cuenta productos y daría otra cifra
    { Icon: Truck,    label: 'Lo que piden', value: ordenes.length,           sub: ordenes.length ? `pedidos en ${plural(sucursalesPorSurtir, 'sucursal', 'sucursales')}` : 'inventario en orden', alert: ordenes.length > 0, iconColor: ordenes.length ? '#B42318' : '#59636F', path: '/inventario?ver=por-surtir' },
  ]

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

      {/* ══ HERO DEL PANEL (claro) ════════════════════════════ */}
      <div className="panel-hero">
        <div className="min-w-0">
          <h1 ref={titulo} className="panel-hero-title">{diaLargo(hoy)}</h1>
          <div className="panel-hero-tags">
            <p className="panel-hero-sub">Todas las sucursales</p>
            <EnVivo error={error} />
            {r.hoy.canceladas > 0 && !sinDatos && (
              <button onClick={ir('/ventas')} className="cancel-chip-light">
                <XCircle size={12} /> {r.hoy.canceladas} cancelada{r.hoy.canceladas > 1 ? 's' : ''} hoy
              </button>
            )}
          </div>
        </div>
        {/* Primero lo de hoy; el mes en segundo renglón. No se repiten en los indicadores */}
        <div className="panel-hero-metric">
          <p className="panel-hero-metric-label">Ventas de hoy</p>
          <p className="panel-hero-metric-value">{sinDatos ? '—' : <Cifra>{pesosCorto(r.hoy.vendido)}</Cifra>}</p>
          <p className="panel-hero-metric-sub" style={{ color: sinDatos || r.delta == null || !r.hoy.completadas ? undefined : r.delta >= 0 ? '#146C34' : '#B42318' }}>
            {sinDatos ? ' ' : !r.hoy.completadas ? 'aún sin ventas' : r.delta == null ? 'sin canceladas ni devoluciones' : `${r.delta >= 0 ? '+' : '−'}${Math.abs(r.delta)}% vs ayer a esta hora`}
          </p>
        </div>
      </div>

      <AvisoError error={error} onReintentar={recargar} />

      {pendientes.length > 0 && (
        <section className="card" aria-labelledby="para-revisar" style={{ padding: '14px 16px', borderLeft: '4px solid #B45309' }}>
          <h2 id="para-revisar" style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.9375rem', fontWeight: 600, color: '#20242A' }}>
            <AlertTriangle size={16} color="#B45309" aria-hidden="true" /> Para revisar hoy
          </h2>
          <ul style={{ listStyle: 'none', margin: '8px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
            {pendientes.map(p => (
              <li key={p.id}>
                <button onClick={ir(destinoDe(p))} className="accion-tactil"
                  style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '8px 6px', borderRadius: 8, background: 'none', border: 0, cursor: 'pointer', textAlign: 'left', color: '#20242A', fontSize: '0.875rem' }}>
                  <span>{p.texto}</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 2, color: '#B45309', fontWeight: 600, whiteSpace: 'nowrap', fontSize: '0.8125rem' }}>
                    {p.accion} <ChevronRight size={14} aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* ══ KPI GRID: cada indicador lleva a su pantalla; es un botón de verdad, también con teclado ══ */}
      <div data-recorrido="indicadores" className="kpi-grupo">
        {kpis.map(({ Icon, label, value, sub, good, alert, iconColor, path }) => (
          <button key={label} type="button" className="kpi-enlace" onClick={ir(path)}>
            <span className="kpi-cell-label">
              <Icon size={15} color={iconColor} aria-hidden="true" style={{ flexShrink: 0 }} />
              {label}
            </span>
            {cargando
              ? <SkeletonLine w="w-2/3" h="h-7" />
              : <span className={`kpi-cell-value${String(value).length > 9 ? ' kpi-larga' : ''}`} style={{ color: '#20242A' }}>{sinDatos ? '—' : <Cifra>{value}</Cifra>}</span>}
            <span className="kpi-cell-sub" style={{ color: good ? '#146C34' : alert ? '#B42318' : '#59636F' }}>{sinDatos ? ' ' : sub}</span>
          </button>
        ))}
      </div>

      <AvisoPrimerosPasos />

      {/* ══ GRID 60/40: cada renglón empareja el alto de sus dos tarjetas ══ */}
      <div className="dashboard-grid">

        {/* Ventas de los últimos 7 días */}
        <div className="card p-5" style={tarjeta}>
          <Encabezado
            icon={CalendarDays}
            titulo="Ventas de los últimos 7 días"
            nota={<>Total: <strong style={{ color: '#20242A' }}>{sinDatos ? '—' : pesos(r.semana.reduce((s, d) => s + d.centavos, 0))}</strong> · sin canceladas ni devoluciones</>}
            accion="Ver ventas"
            onAccion={ir('/ventas')}
          />
          {/* La gráfica ocupa el alto que le deje la tarjeta de al lado */}
          <div style={{ flex: 1, minHeight: 200, position: 'relative' }}>
            {/* Una semana sin ventas no se dibuja como gráfica vacía con un eje de $0 a $4 */}
            {!cargando && (sinDatos || r.semana.every(d => !d.centavos))
              ? <Vacio>{sinDatos ? 'No se pudieron cargar las ventas.' : 'Sin ventas en los últimos 7 días.'}</Vacio>
              : <div style={{ position: 'absolute', inset: 0 }}>
              <Grafica titulo="Ventas de los últimos 7 días" datos={r.semana} etiqueta="etiqueta" valor="total">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={r.semana} barCategoryGap="32%" margin={{ top: 8, left: 0, right: 4, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 0" stroke="#E6DED6" vertical={false} />
                  <XAxis dataKey="etiqueta" tick={{ fontSize: 10, fill: '#59636F', fontWeight: 600 }} axisLine={false} tickLine={false} />
                  {/* Eje con montos para leer la gráfica sin pasar el mouse */}
                  <YAxis tick={{ fontSize: 10, fill: '#59636F' }} axisLine={false} tickLine={false} width={46} tickFormatter={pesosEje} />
                  <Tooltip content={props => <ChartTooltip {...props} format={fmtDec} />} cursor={{ fill: 'rgba(180,83,9,.06)' }} />
                  <Bar {...crecerBarras()} dataKey="total" radius={[7, 7, 2, 2]}>
                    {r.semana.map(d => <Cell key={d.dia} fill={d.dia === diaLocal(hoy) ? '#B45309' : '#F2C7A1'} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
              </Grafica>
            </div>}
          </div>
        </div>

        {/* Últimas ventas (en teléfono no: están a un toque, en Ventas) */}
        <div className="card p-5 max-sm:hidden!" style={tarjeta}>
          <Encabezado icon={Receipt} titulo="Últimas ventas de hoy" accion="Ver todas" onAccion={ir('/ventas')} />

          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {ultimas.map((v, i) => {
              const cancelada = esCancelada(v)
              return (
                <div key={v.id}>
                  {i > 0 && <div style={{ height: 1, background: '#E6DED6', margin: '0 4px' }} />}
                  <div style={filaLista}>
                    {cancelada
                      ? <XCircle size={17} color="#B42318" aria-hidden="true" style={{ flexShrink: 0 }} />
                      : <Receipt size={17} color="#59636F" aria-hidden="true" style={{ flexShrink: 0 }} />}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p className="truncate" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#20242A' }}>{v.folio}</p>
                      <p className="truncate" style={{ fontSize: '0.6875rem', color: '#59636F' }}>
                        {hora(v.fecha)} · {v.cajero?.nombre_completo ?? nombreCorto(v.sucursal_id)}{cancelada ? ' · cancelada' : ''}
                      </p>
                    </div>
                    <span style={{ fontSize: '0.8125rem', fontWeight: 800, color: cancelada ? '#B42318' : '#20242A', textDecoration: cancelada ? 'line-through' : 'none', flexShrink: 0 }}>
                      {pesos(v.total_centavos)}
                    </span>
                  </div>
                </div>
              )
            })}
            {!cargando && ultimas.length === 0 && <Vacio>{sinDatos ? 'No se pudieron cargar las ventas.' : 'Todavía no hay ventas hoy.'}</Vacio>}
          </div>
        </div>
      </div>

      <div className="dashboard-grid">

        {/* Meta del mes */}
        <div className="card p-5" style={tarjeta}>
          <Encabezado icon={Target} titulo={`Meta de ${mesNombre(hoy)}`} nota={r.desdeDia ? null : 'Línea gris: avance esperado a hoy'} accion="Ver sucursales" onAccion={ir('/sucursales')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, flex: 1, justifyContent: 'space-around' }}>
            {/* Sin todas las ventas del mes, el avance saldría bajo sin serlo */}
            {r.desdeDia && <Vacio>Son demasiadas ventas para sumar el mes aquí.</Vacio>}
            {!r.desdeDia && metasVistas.visibles.map(m => {
              const color = m.avance >= esperado ? '#146C34' : m.avance >= esperado * 0.8 ? '#8A5100' : '#B42318'
              return (
                <div key={m.id}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 5 }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#20242A' }}>{nombreCorto(m.id)}</span>
                    <span style={{ fontSize: '0.6875rem', color: '#59636F' }}>
                      {pesosCorto(m.vendido)} de {pesosCorto(m.meta)} · <strong style={{ color }}>{m.avance}%</strong>
                    </span>
                  </div>
                  <div className="progress-track" style={{ position: 'relative' }}>
                    <div className="progress-fill" style={{ width: `${Math.min(100, m.avance)}%`, background: color }} />
                    {/* Lo que debería llevar el mes a la fecha */}
                    <span title="Avance esperado a la fecha" style={{ position: 'absolute', top: -2, bottom: -2, left: `${esperado}%`, width: 2, background: '#20242A', opacity: .35, borderRadius: 2 }} />
                  </div>
                </div>
              )
            })}
            <VerMas {...metasVistas.pieza} />
            {!cargando && r.metas.length === 0 && <Vacio>{sinDatos ? 'No se pudieron cargar las metas.' : 'No hay metas capturadas para este mes.'}</Vacio>}
          </div>
        </div>

        {/* Cajas abiertas (en teléfono no: están a un toque, en Cortes) */}
        <div className="card p-5 max-sm:hidden!" style={tarjeta}>
          <Encabezado icon={Monitor} titulo="Cajas abiertas ahora" accion="Ver cortes" onAccion={ir('/cajas')} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            {abiertas.slice(0, 6).map((t, i) => (
              <div key={t.id}>
                {i > 0 && <div style={{ height: 1, background: '#E6DED6', margin: '0 4px' }} />}
                <div style={filaLista}>
                  <Monitor size={17} color="#59636F" aria-hidden="true" style={{ flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <p className="truncate" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#20242A' }}>{t.caja?.nombre ?? 'Caja'} · {nombreCorto(t.sucursal_id)}</p>
                    <p className="truncate" style={{ fontSize: '0.6875rem', color: '#59636F' }}>{t.cajero?.nombre_completo ?? '—'}</p>
                  </div>
                  <span style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#59636F', flexShrink: 0, fontVariantNumeric: 'tabular-nums' }}>desde {hora(t.abierto_en)}</span>
                </div>
              </div>
            ))}
            {abiertas.length > 6 && <p style={{ fontSize: '0.75rem', color: '#59636F', padding: '8px 6px 0' }}>y {abiertas.length - 6} más</p>}
            {!cargando && abiertas.length === 0 && <Vacio>{sinDatos ? 'No se pudieron cargar las cajas.' : 'Ninguna caja abierta en este momento.'}</Vacio>}
          </div>
        </div>
      </div>
    </div>
  )
}
