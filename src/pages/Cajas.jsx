import { useState, useEffect, useMemo } from 'react'
import { Monitor, Banknote, DollarSign, ArrowUpCircle, ArrowDownCircle, Eye, Scissors, TrendingUp, Scale, Users, ChevronRight, Info, StickyNote, AlertTriangle } from 'lucide-react'
import { SkeletonTableRows } from '../components/Skeleton'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import SearchInput from '../components/SearchInput'
import PageHeader from '../components/PageHeader'
import FilaDesglose from '../components/FilaDesglose'
import TituloTarjeta from '../components/TituloTarjeta'
import KpiBar from '../components/KpiBar'
import Pagination from '../components/Pagination'
import { usePaginas } from '../hooks/usePorPartes'
import Interruptor from '../components/Interruptor'
import Modal from '../components/Modal'
import EmptyState from '../components/EmptyState'
import InfoCell from '../components/InfoCell'
import AvisoError from '../components/AvisoError'
import EnVivo from '../components/EnVivo'
import SelectorSucursal from '../components/SelectorSucursal'
import FiltroPeriodo from '../components/FiltroPeriodo'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useDebounce } from '../hooks/useDebounce'

import { useConsulta } from '../hooks/useConsulta'
import { usePeriodo } from '../hooks/usePeriodo'
import { useSucursales } from '../hooks/useSucursales'
import { listarTurnosAbiertos, listarTodosLosCortes } from '../api/cajas'
import { estadoCajas, listarSinRespaldo } from '../api/organizacion'
import { useVer } from '../hooks/useVer'
import { movimientosDeTurno, signoMovimiento, diferenciasPorCajero, estadoCaja as estadoDe, hojaValida } from '../lib/calculos'
import { pesos, fecha, hora, fechaHora, diaCorto, rangoCorto, horario, plural, sinAcentos, contiene, ordenNatural, deCuando, diaLocal, sumarDias } from '../utils/fmt'
import { useEstadoSesion } from '../hooks/useEstadoSesion'

const PER_PAGE = 8

// Diferencia del corte = contado − esperado: negativa es faltante, positiva es sobrante.
function diferenciaDe(centavos) {
  if (centavos == null) return { label: 'Sin corte', color: 'gray', tono: '#59636F' }
  if (centavos === 0)   return { label: 'Sin diferencia', color: 'green', tono: '#146C34' }
  return centavos < 0
    ? { label: `Faltante ${pesos(-centavos)}`, color: 'red',   tono: '#B42318' }
    : { label: `Sobrante ${pesos(centavos)}`,  color: 'amber', tono: '#8A5100' }
}

// "+$150.00", "−$2,000.00" o "$0.00": el signo solo cuando hubo movimiento.
const conSigno = (centavos, signo) => `${centavos ? signo : ''}${pesos(centavos)}`

function tiempoAbierta(desde) {
  const minutos = Math.max(0, Math.floor((Date.now() - new Date(desde).getTime()) / 60000))
  const h = Math.floor(minutos / 60)
  return h ? `${h} h ${minutos % 60} min` : `${minutos} min`
}

/* ── Detalle de un turno: corte y movimientos de efectivo ──── */
function DetalleTurno({ turno, onClose }) {
  const abierto = turno.estado === 'ABIERTO'
  const dif = diferenciaDe(turno.diferencia_centavos)
  const movimientos = [...(turno.movimientos_caja ?? [])].sort((a, b) => String(a.fecha).localeCompare(String(b.fecha)))

  return (
    <Modal
      onClose={onClose}
      header={
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold" style={{ color: '#20242A' }}>{turno.cajaNombre}</h3>
            <Badge label={abierto ? 'Abierta' : 'Cerrada'} color={abierto ? 'green' : 'gray'} />
          </div>
          <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>{turno.sucursalNombre}</p>
        </div>
      }
    >
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-3 gap-3">
          <InfoCell label="Cajero" value={turno.cajeroNombre} center />
          <InfoCell label="Apertura" value={`${diaCorto(turno.abierto_en)} ${hora(turno.abierto_en)}`} center />
          <InfoCell label="Cierre" value={abierto ? '—' : `${diaCorto(turno.cerrado_en)} ${hora(turno.cerrado_en)}`} center />
        </div>

        <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid #E6DED6' }}>
          <div className="px-4 py-2.5" style={{ background: '#F6F2EE', borderBottom: '1px solid #E6DED6' }}>
            <p className="text-[0.8125rem] font-semibold" style={{ color: '#59636F' }}>{abierto ? 'Efectivo del turno' : 'Corte de caja'}</p>
          </div>
          <div>
            {[
              { label: 'Con lo que empezó', value: pesos(turno.fondo_inicial_centavos), color: '#59636F', icon: DollarSign },
              !abierto && { label: 'Ventas en efectivo (+)', value: pesos(turno.efectivo_esperado_centavos - turno.fondo_inicial_centavos - turno.entradas + turno.retiros), color: '#59636F', icon: Banknote },
              { label: 'Entradas (+)',      value: conSigno(turno.entradas, '+'),       color: '#59636F', icon: ArrowUpCircle },
              { label: 'Retiros (−)',       value: conSigno(turno.retiros, '−'),        color: '#59636F', icon: ArrowDownCircle },
              !abierto && { label: 'Efectivo esperado', value: pesos(turno.efectivo_esperado_centavos), color: '#20242A', icon: TrendingUp },
              !abierto && { label: 'Efectivo contado',  value: pesos(turno.efectivo_contado_centavos),  color: '#20242A', icon: Scissors },
            ].filter(Boolean).map(item => (
              <div key={item.label} className="flex items-center justify-between px-4 py-3" style={{ borderBottom: '1px solid #E6DED6' }}>
                <div className="flex items-center gap-2.5">
                  <item.icon className="w-4 h-4 flex-shrink-0" style={{ color: item.color }} />
                  <span className="text-sm" style={{ color: '#59636F' }}>{item.label}</span>
                </div>
                <span className="text-sm font-bold" style={{ color: item.color }}>{item.value}</span>
              </div>
            ))}
            {!abierto && (
              <div className="flex items-center justify-between px-4 py-3.5" style={{ background: turno.diferencia_centavos ? `${dif.tono}14` : 'rgba(21,128,61,.08)' }}>
                <span className="text-sm font-bold" style={{ color: '#20242A' }}>Diferencia</span>
                <span className="text-base font-bold" style={{ color: dif.tono }}>{dif.label}</span>
              </div>
            )}
          </div>
        </div>

        {abierto && (
          <div className="rounded-xl px-4 py-3 flex items-center gap-2" style={{ background: '#FFF1E5', border: '1px solid #F2C7A1' }}>
            <Info className="w-4 h-4 flex-shrink-0" style={{ color: '#B45309' }} />
            <p className="text-xs font-semibold" style={{ color: '#B45309' }}>Turno abierto: el corte aparece al cerrarlo.</p>
          </div>
        )}

        {movimientos.length > 0 && (
          <div>
            <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: '#59636F' }}>Movimientos de efectivo</p>
            <div className="space-y-1.5">
              {movimientos.map((m, i) => {
                const retiro = signoMovimiento(m) < 0
                return (
                  <div key={`${m.fecha}-${i}`} className="flex items-center justify-between gap-3 rounded-xl px-3 py-2" style={{ background: '#F6F2EE' }}>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold wrap-break-word" style={{ color: '#20242A' }}>{m.concepto || (retiro ? 'Retiro' : 'Entrada')}</p>
                      <p className="text-xs" style={{ color: '#59636F' }}>{hora(m.fecha)}</p>
                    </div>
                    <span className="text-sm font-bold flex-shrink-0" style={{ color: '#20242A' }}>
                      {retiro ? '−' : '+'}{pesos(m.monto_centavos)}
                    </span>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {turno.notas_cierre && (
          <div className="rounded-xl px-4 py-3 flex items-start gap-2" style={{ background: '#F6F2EE' }}>
            <StickyNote className="w-4 h-4 flex-shrink-0 mt-0.5" style={{ color: '#59636F' }} />
            <p className="text-xs" style={{ color: '#59636F' }}><strong>Notas del cierre:</strong> {turno.notas_cierre}</p>
          </div>
        )}

        {!abierto && turno.cerro?.nombre_completo && (
          <p className="text-xs" style={{ color: '#59636F' }}>Cerró el turno: <strong style={{ color: '#59636F' }}>{turno.cerro.nombre_completo}</strong></p>
        )}
      </div>
      <div className="px-6 py-4 flex justify-end" style={{ borderTop: '1px solid #E6DED6' }}>
        <button onClick={onClose} className="btn-primary">Cerrar</button>
      </div>
    </Modal>
  )
}

function ComputadorasCaja() {
  const consulta = useConsulta(estadoCajas, [])
  // Va aparte: si no se puede leer, el estado de las cajas se ve igual
  const respaldos = useConsulta(listarSinRespaldo, [])
  // Sin señal se ve lo último que se supo: «En línea» de hace dos días no dice nada de ahora
  const viejo = consulta.copiaDe && !consulta.actualizando
  useEffect(() => {
    const id = setInterval(() => consulta.recargar(), 60000)
    return () => clearInterval(id)
  }, [consulta.recargar]) // eslint-disable-line react-hooks/exhaustive-deps
  const lista = useMemo(() => (consulta.datos ?? [])
    .map(c => ({ ...c, sinRespaldo: c.activo ? respaldos.datos?.find(r => r.dispositivo_id === c.dispositivo_id)?.detalle : null,
      estado: viejo ? { orden: 9, texto: 'No se sabe', color: 'gray' } : estadoDe(c) }))
    .sort((a, b) => a.estado.orden - b.estado.orden || ordenNatural(a.sucursal, b.sucursal)),
  [consulta.datos, viejo, respaldos.datos])
  const computadoras = usePaginas(lista, PER_PAGE)
  if (consulta.cargando) return <SkeletonTableRows rows={3} />
  if (consulta.error || lista.length === 0) return null
  const problemas = lista.filter(c => c.estado.orden <= 1 || c.sinRespaldo).length
  return (
    <div className="card overflow-hidden" id="ver-computadoras">
      <div className="section-head">
        <div className="flex items-center gap-2 flex-wrap">
          <Monitor className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
          <span className="section-head-text"><strong>Estado de las cajas</strong></span>
          <span style={{ fontSize: '.75rem', color: problemas ? '#B42318' : '#59636F' }}>
            {viejo ? `sin conexión: es lo de ${deCuando(consulta.copiaDe)}` : `${problemas ? `${plural(problemas, 'necesita', 'necesitan')} revisión` : 'todas bien'} · cada una avisa cada minuto`}
          </span>
        </div>
      </div>
      <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Estado de las computadoras de caja">
        <table className="table-modern">
          <thead>
            <tr>
              <th>Computadora</th>
              <th>Estado</th>
              <th className="hidden sm:table-cell">Último aviso</th>
              <th className="hidden md:table-cell">Turno abierto</th>
              <th className="hidden lg:table-cell">Versión</th>
            </tr>
          </thead>
          <tbody>
            {computadoras.visibles.map(c => (
              <tr key={c.dispositivo_id}>
                <td>
                  <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{c.nombre}</p>
                  <p className="text-xs" style={{ color: '#59636F' }}>{c.sucursal ?? 'Sin sucursal'}</p>
                </td>
                <td>
                  <Badge label={c.estado.texto} color={c.estado.color} />
                  {c.pendientes > 0 && <p className="text-xs mt-1" style={{ color: '#59636F' }}>{plural(c.pendientes, 'cambio')} por subir</p>}
                  {c.sinRespaldo && <p className="text-xs mt-1" style={{ color: '#B42318', minWidth: 170, maxWidth: 320, whiteSpace: 'normal' }}>{c.sinRespaldo}</p>}
                </td>
                <td className="hidden sm:table-cell text-sm" style={{ color: '#59636F' }}>{c.ultimo_contacto ? fechaHora(c.ultimo_contacto) : '—'}</td>
                <td className="hidden md:table-cell text-sm" style={{ color: '#59636F' }}>{c.turno_de ? `${c.turno_de} · desde ${hora(c.turno_desde)}` : '—'}</td>
                <td className="hidden lg:table-cell text-sm" style={{ color: '#59636F' }}>{c.version ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination {...computadoras.pieza} />
      <p className="text-xs px-5 py-3" style={{ color: '#59636F' }}>
        «Desconectada»: lleva más de una hora sin avisar (apagada o sin internet). Sigue vendiendo y sube todo al volver la conexión.
      </p>
    </div>
  )
}

export default function Cajas() {
  const { sucursales, nombreCorto, nombreSucursal } = useSucursales()

  const [search, setSearch] = useEstadoSesion('cajas:buscar', '')
  const debouncedSearch = useDebounce(search)
  const periodo = usePeriodo('semana', 'cajas')
  const { dateFrom, dateTo, desde, hasta } = periodo
  const [sucursalId, setSucursalId] = useEstadoSesion('cajas:sucursal', '')
  const [hoja, setPage] = useState(1)
  const [detalle, setDetalle] = useState(null)
  // Solo los cortes que no cuadraron: lo que hay que revisar.
  const [soloDiferencia, setSoloDiferencia] = useState(false)
  const verDiferencias = () => {
    setSoloDiferencia(true)
    requestAnimationFrame(() => (document.getElementById('ver-diferencias') ?? document.getElementById('ver-tarde'))?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  // Del aviso «cerró con diferencia» se llega directo a esos cortes
  const { ver, key } = useVer()
  useEffect(() => {
    // Lo que se dejó buscando antes escondía justo el corte del aviso
    if (ver === 'diferencias' || ver === 'tarde') { setSoloDiferencia(true); setSearch(''); setSucursalId('') }
    if (ver === 'diferencias') periodo.elegirPreset('hoy')
    // Los que llegaron tarde pueden ser de la semana o del mes pasado: se abren los últimos 30 días
    if (ver === 'tarde') periodo.cambiarFecha(diaLocal(sumarDias(new Date(), -30)), diaLocal())
  }, [ver, key]) // eslint-disable-line react-hooks/exhaustive-deps

  const filtroSucursal = sucursalId || undefined

  const abiertas = useConsulta(
    () => listarTurnosAbiertos({ sucursalId: filtroSucursal }),
    [sucursalId],
    { enVivo: ['turnos_caja'] },
  )
  const cortes = useConsulta(
    () => listarTodosLosCortes({ sucursalId: filtroSucursal, desde, hasta }),
    [sucursalId, desde, hasta],
    { enVivo: ['turnos_caja'] },
  )

  const modelo = useMemo(() => {
    const armar = (t) => ({
      ...t,
      ...movimientosDeTurno(t),
      cajaNombre: t.caja?.nombre ?? 'Caja',
      cajeroNombre: t.cajero?.nombre_completo ?? '—',
      sucursal: nombreCorto(t.sucursal_id),
      sucursalNombre: nombreSucursal(t.sucursal_id),
    })
    const q = sinAcentos(debouncedSearch.trim())
    const coincide = (t) => !q || [t.cajaNombre, t.cajeroNombre, t.sucursal].some(x => contiene(x, q))
    return {
      abiertas: (abiertas.datos ?? []).map(armar).filter(coincide),
      cortes:   (cortes.datos?.filas ?? []).map(armar).filter(coincide),
    }
  }, [abiertas.datos, cortes.datos, debouncedSearch, nombreCorto, nombreSucursal])

  const stats = useMemo(() => {
    let faltantes = 0, sobrantes = 0, neta = 0, contado = 0
    for (const c of modelo.cortes) {
      const d = c.diferencia_centavos ?? 0
      neta += d
      contado += c.efectivo_contado_centavos ?? 0
      if (d < 0) faltantes++
      else if (d > 0) sobrantes++
    }
    // La caja que lleva más tiempo abierta
    const primeraAbierta = modelo.abiertas.reduce((min, t) => (!min || t.abierto_en < min ? t.abierto_en : min), null)
    return { faltantes, sobrantes, neta, contado, primeraAbierta, cuadrados: modelo.cortes.length - faltantes - sobrantes }
  }, [modelo.cortes, modelo.abiertas])

  // Quién cuadra y quién no: los cortes del periodo por cajero, primero quien más faltante acumula
  const porCajero = useMemo(() => diferenciasPorCajero(modelo.cortes, c => c.cajeroNombre, c => c.usuario_id ?? c.cajeroNombre), [modelo.cortes])

  const cortesVisibles = useMemo(() => soloDiferencia ? modelo.cortes.filter(c => (c.diferencia_centavos ?? 0) !== 0) : modelo.cortes, [modelo.cortes, soloDiferencia])
  const abiertasVistas = usePaginas(modelo.abiertas, PER_PAGE)
  const page = hojaValida(hoja, cortesVisibles.length, PER_PAGE)
  const paginados = useMemo(() => cortesVisibles.slice((page - 1) * PER_PAGE, page * PER_PAGE), [cortesVisibles, page])

  useEffect(() => { setPage(1) }, [debouncedSearch, sucursalId, desde, hasta, soloDiferencia])
  useEscapeKey(() => setDetalle(null))

  const totalCortes = cortes.datos?.total ?? 0
  const conDiferencia = stats.faltantes + stats.sobrantes

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const sinDatos = abiertas.datos === undefined || cortes.datos === undefined
  const estadoKpi = abiertas.cargando || cortes.cargando ? 'cargando' : sinDatos ? 'error' : null

  return (
    <div className="space-y-6">

      <PageHeader breadcrumb="Cajas" title="Cortes de caja"
        estado={<EnVivo actualizando={abiertas.actualizando || cortes.actualizando} error={abiertas.error || cortes.error} />} />

      {/* ══ Filtros: arriba de todo lo que cambian ════════════════ */}
      <div className="barra-filtros">
        <SearchInput value={search} onChange={setSearch} placeholder="Buscar caja, cajero o sucursal…" resultCount={modelo.cortes.length + modelo.abiertas.length} className="barra-filtros-busqueda" />
        <FiltroPeriodo periodo={periodo} />
        <SelectorSucursal value={sucursalId} onChange={setSucursalId} sucursales={sucursales} soloTiendas />
      </div>

      <KpiBar estado={estadoKpi} items={[
        { icon: Monitor, label: 'Abiertas ahora', value: modelo.abiertas.length, good: modelo.abiertas.length > 0, sub: stats.primeraAbierta ? `la primera desde ${deCuando(stats.primeraAbierta)}` : 'ninguna en este momento' },
        { icon: Scissors, label: 'Cortes', value: modelo.cortes.length,                                     sub: modelo.cortes.length ? `${pesos(stats.contado)} contados` : 'ninguno en el periodo' },
        { icon: AlertTriangle, label: 'Con diferencia', value: conDiferencia, alert: conDiferencia > 0,                  sub: `${plural(stats.faltantes, 'faltante')} · ${plural(stats.sobrantes, 'sobrante')}`,
          onClick: conDiferencia > 0 ? verDiferencias : undefined, ayuda: 'Ver solo los cortes que no cuadraron' },
        { icon: Scale, label: 'Diferencia neta', value: `${stats.neta < 0 ? '−' : ''}${pesos(Math.abs(stats.neta))}`, alert: stats.neta < 0, good: stats.neta === 0 && modelo.cortes.length > 0, sub: 'contado − esperado' },
      ]} />

      <AvisoError error={abiertas.error || cortes.error} onReintentar={() => { abiertas.recargar(); cortes.recargar() }} />

      {/* ══ Cortes de caja ════════════════════════════════════════ */}
      {cortes.cargando ? <SkeletonTableRows /> : (
        <div className="card overflow-hidden" id={ver === 'tarde' ? 'ver-tarde' : 'ver-diferencias'}>
          <div className="section-head flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <Scissors className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Cortes de caja</strong></span>
              <span style={{ fontSize: '.75rem', color: '#59636F' }}>{rangoCorto(dateFrom, dateTo)}</span>
              {conDiferencia > 0 && <span className="badge" style={{ background: 'rgba(180,35,24,.1)', color: '#B42318' }}>{conDiferencia} con diferencia</span>}
            </div>
            {conDiferencia > 0 && (
              <Interruptor activo={soloDiferencia} onChange={setSoloDiferencia}>
                Solo con diferencia <span className="interruptor-cuenta">{conDiferencia}</span>
              </Interruptor>
            )}
          </div>
          {cortes.datos?.truncado && (
            <p className="px-5 py-2 text-xs font-semibold" style={{ color: '#B45309', background: '#FFF1E5', borderBottom: '1px solid #E6DED6' }}>
              El periodo tiene {totalCortes} cortes y no caben todos: los totales son parciales. Acorta el rango.
            </p>
          )}
          {/* Móvil: un renglón por corte, igual que las cajas abiertas */}
          <ul className="sm:hidden lista-movil">
            {paginados.map(c => {
              const dif = diferenciaDe(c.diferencia_centavos)
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => setDetalle(c)} className="lista-movil-fila"
                    style={c.diferencia_centavos < 0 ? { background: 'rgba(180,35,24,.04)' } : undefined}>
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold min-w-0 wrap-break-word" style={{ color: '#20242A' }}>{c.cajaNombre} · {c.sucursal}</span>
                      <Estado label={dif.label} color={dif.color} normal={c.diferencia_centavos === 0} />
                    </span>
                    <span className="flex items-center justify-between gap-3 mt-1">
                      {/* Si cerró otro día, el horario ya trae los dos días */}
                      <span className="text-xs min-w-0" style={{ color: '#59636F' }}>{c.cajeroNombre} · <span className="whitespace-nowrap">{horario(c.abierto_en, c.cerrado_en)}{diaLocal(c.abierto_en) === diaLocal(c.cerrado_en) && `, ${diaCorto(c.cerrado_en)}`}</span></span>
                      <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#CFC5BB' }} aria-hidden="true" />
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
          <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de cortes de caja">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Caja</th>
                  <th className="hidden lg:table-cell">Cajero</th>
                  <th>Turno</th>
                  <th className="hidden md:table-cell">Esperado</th>
                  <th className="hidden md:table-cell">Contado</th>
                  <th>Diferencia</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {paginados.map(c => {
                  const dif = diferenciaDe(c.diferencia_centavos)
                  return (
                    <tr key={c.id} style={c.diferencia_centavos < 0 ? { background: 'rgba(180,35,24,.04)', borderLeft: '3px solid rgba(180,35,24,.4)' } : {}}>
                      <td>
                        <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{c.cajaNombre}</p>
                        <p className="text-xs" style={{ color: '#59636F' }}>{c.sucursal}</p>
                      </td>
                      <td className="hidden lg:table-cell"><span className="text-sm" style={{ color: '#59636F' }}>{c.cajeroNombre}</span></td>
                      <td className="whitespace-nowrap">
                        <p className="text-xs font-medium" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{horario(c.abierto_en, c.cerrado_en)}</p>
                        <p className="text-xs" style={{ color: '#59636F' }}>{fecha(c.cerrado_en)}</p>
                      </td>
                      <td className="hidden md:table-cell"><span className="text-sm" style={{ color: '#59636F' }}>{pesos(c.efectivo_esperado_centavos)}</span></td>
                      <td className="hidden md:table-cell"><span className="text-sm font-semibold" style={{ color: '#20242A' }}>{pesos(c.efectivo_contado_centavos)}</span></td>
                      <td><Estado label={dif.label} color={dif.color} normal={c.diferencia_centavos === 0} /></td>
                      <td>
                        <button onClick={() => setDetalle(c)} className="action-btn" title="Ver corte" aria-label={`Ver corte de ${c.cajaNombre}`}>
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          {modelo.cortes.length === 0 && cortes.datos !== undefined && (
            <EmptyState icon={Scissors} title="Sin cortes en este periodo" subtitle="Prueba con un rango de fechas más amplio." />
          )}
          <Pagination total={cortesVisibles.length} page={page} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}

      {/* ══ Cajas abiertas: son de este momento, el periodo no las cambia.
           Tabla compacta como la de cortes; antes era una tarjeta grande por caja que repetía el mismo fondo ══ */}
      {abiertas.cargando ? <SkeletonTableRows rows={3} /> : (
        <div className="card overflow-hidden">
          <div className="section-head">
            <div className="flex items-center gap-2 flex-wrap">
              <Monitor className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Abiertas ahora</strong></span>
              {abiertas.datos !== undefined && <span style={{ fontSize: '.75rem', color: '#59636F' }}>{plural(modelo.abiertas.length, 'caja')} · no dependen del periodo</span>}
            </div>
          </div>

          {/* Móvil: un renglón por caja; al tocarlo se abre su turno */}
          <ul className="sm:hidden lista-movil">
            {abiertasVistas.visibles.map(c => (
              <li key={c.id}>
                <button type="button" onClick={() => setDetalle(c)} className="lista-movil-fila">
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold min-w-0 wrap-break-word" style={{ color: '#20242A' }}>{c.cajaNombre} · {c.sucursal}</span>
                  </span>
                  <span className="flex items-center justify-between gap-3 mt-1">
                    <span className="text-xs min-w-0 wrap-break-word" style={{ color: '#59636F' }}>{c.cajeroNombre} · desde {hora(c.abierto_en)}, {tiempoAbierta(c.abierto_en)}</span>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#CFC5BB' }} aria-hidden="true" />
                  </span>
                  <span className="block text-xs mt-1" style={{ color: '#59636F' }}>
                      {[`empezó con ${pesos(c.fondo_inicial_centavos)}`, c.entradas > 0 && `entradas ${conSigno(c.entradas, '+')}`, c.retiros > 0 && `retiros ${conSigno(c.retiros, '−')}`].filter(Boolean).map((t, i) => <span key={t}>{i > 0 && ' · '}<span className="whitespace-nowrap">{t}</span></span>)}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de cajas abiertas">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Caja</th>
                  <th>Cajero</th>
                  <th>Abierta desde</th>
                  <th>Empezó con</th>
                  <th className="hidden lg:table-cell">Entradas</th>
                  <th className="hidden lg:table-cell">Retiros</th>
                  <th>Detalle</th>
                </tr>
              </thead>
              <tbody>
                {abiertasVistas.visibles.map(c => (
                  <tr key={c.id}>
                    <td>
                      <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{c.cajaNombre}</p>
                      <p className="text-xs" style={{ color: '#59636F' }}>{c.sucursal}</p>
                    </td>
                    <td><span className="text-sm" style={{ color: '#59636F' }}>{c.cajeroNombre}</span></td>
                    <td className="whitespace-nowrap" title={`Abierta desde ${fechaHora(c.abierto_en)}`}>
                      <p className="text-xs font-medium" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{hora(c.abierto_en)}</p>
                      <p className="text-xs" style={{ color: '#59636F' }}>{tiempoAbierta(c.abierto_en)}</p>
                    </td>
                    <td><span className="text-sm font-semibold" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{pesos(c.fondo_inicial_centavos)}</span></td>
                    <td className="hidden lg:table-cell"><span className="text-sm" style={{ color: c.entradas ? '#B45309' : '#59636F', fontVariantNumeric: 'tabular-nums' }}>{conSigno(c.entradas, '+')}</span></td>
                    <td className="hidden lg:table-cell"><span className="text-sm" style={{ color: c.retiros ? '#B42318' : '#59636F', fontVariantNumeric: 'tabular-nums' }}>{conSigno(c.retiros, '−')}</span></td>
                    <td>
                      <button onClick={() => setDetalle(c)} className="action-btn" title="Ver turno" aria-label={`Ver turno de ${c.cajaNombre}, ${c.sucursal}`}>
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination {...abiertasVistas.pieza} />
          {modelo.abiertas.length === 0 && abiertas.datos !== undefined && (
            <EmptyState icon={Monitor} title="Ninguna caja abierta" />
          )}
        </div>
      )}

      {/* ══ Resumen de cortes ═════════════════════════════════════ */}
      {modelo.cortes.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          <div className="card p-5 lg:col-span-3">
            <TituloTarjeta icon={Users} titulo="Diferencia por cajero">{plural(modelo.cortes.length, 'corte')} del periodo</TituloTarjeta>
            <ul className="lista-cajeros">
              {porCajero.slice(0, 6).map(x => {
                const detalle = [
                  plural(x.cortes, 'corte'),
                  x.faltantes > 0 && `${x.faltantes} con faltante`,
                  x.sobrantes > 0 && `${x.sobrantes} con sobrante`,
                ].filter(Boolean).join(' · ')
                return (
                  <li key={x.nombre}>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold truncate" style={{ color: '#20242A' }}>{x.nombre}</span>
                      <span className="block text-xs" style={{ color: '#59636F' }}>{detalle}</span>
                    </span>
                    <span className="text-sm font-semibold flex-shrink-0" style={{ color: diferenciaDe(x.neta).tono, fontVariantNumeric: 'tabular-nums' }}>
                      {x.neta === 0 ? 'Cuadra' : `${x.neta < 0 ? '−' : '+'}${pesos(Math.abs(x.neta))}`}
                    </span>
                  </li>
                )
              })}
            </ul>
            {porCajero.length > 6 && (
              <p className="text-xs mt-2" style={{ color: '#59636F' }}>Y {plural(porCajero.length - 6, 'cajero')} más; búscalos en la tabla de cortes.</p>
            )}
          </div>

          <div className="card p-5 flex flex-col lg:col-span-2">
            <TituloTarjeta icon={Scissors} titulo="Resultado de los cortes" />
            <div className="flex flex-col gap-3 flex-1 justify-center">
              {[
                { label: 'Sin diferencia', count: stats.cuadrados, color: '#146C34' },
                { label: 'Con faltante',   count: stats.faltantes, color: '#B42318' },
                { label: 'Con sobrante',   count: stats.sobrantes, color: '#8A5100' },
              ].map(s => {
                const pct = Math.round(s.count / modelo.cortes.length * 100)
                return <FilaDesglose key={s.label} etiqueta={s.label} cuenta={plural(s.count, 'corte')} derecha={`${pct}%`} pct={pct} color={s.color} />
              })}
            </div>
          </div>
        </div>
      )}

      <ComputadorasCaja />

      {detalle && <DetalleTurno turno={detalle} onClose={() => setDetalle(null)} />}
    </div>
  )
}
