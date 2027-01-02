import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Truck, Navigation, ShoppingCart, AlertTriangle, Eye, MapPin, ChevronRight, Plus, Edit, Receipt, Route, ClipboardCheck, RotateCcw, Camera, BookOpen, ArrowRight, Store, Ban, PackageCheck, Fuel } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { MapContainer, TileLayer, Polyline, CircleMarker, Tooltip as Etiqueta, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import PageHeader from '../components/PageHeader'
import EnVivo from '../components/EnVivo'
import Gasolina from '../components/Gasolina'
import KpiBar from '../components/KpiBar'
import AvisoError from '../components/AvisoError'
import FiltroPeriodo from '../components/FiltroPeriodo'
import Selector from '../components/Selector'
import Segmentado from '../components/Segmentado'
import { useVer } from '../hooks/useVer'
import BotonExportar from '../components/BotonExportar'
import { descargarExcel } from '../utils/excel'
import Badge from '../components/Badge'
import Estado from '../components/Estado'
import Modal from '../components/Modal'
import ModalFooter from '../components/ModalFooter'
import FormField from '../components/FormField'
import Interruptor from '../components/Interruptor'
import InfoCell from '../components/InfoCell'
import EmptyState from '../components/EmptyState'
import { SkeletonTableRows } from '../components/Skeleton'
import Pagination from '../components/Pagination'
import VerMas from '../components/VerMas'
import SearchInput from '../components/SearchInput'
import { usePaginas, usePorPartes } from '../hooks/usePorPartes'
import { useConsulta } from '../hooks/useConsulta'
import { usePeriodo } from '../hooks/usePeriodo'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import { useEscapeKey } from '../hooks/useEscapeKey'
import { useSucursales } from '../hooks/useSucursales'
import {
  listarJornadas, listarVentasDeJornada, listarMermasDeJornada, listarRecorrido, obtenerChequeo,
  listarRutas, guardarRuta, sucursalesConCajas, cambiarTelefono, listarVehiculos, guardarVehiculo,
  listarPuntosChequeo, guardarPuntoChequeo, configurarChequeo, listarEnviosConError, MAX_ENVIOS, reprocesarEnvio,
  cancelarVentaRuta, listarPedidosSucursales, decidirCarga,
  buscarVentaRuta,
} from '../api/rutas'
import { ultimaPorRuta, resumenJornadas, resumenChequeos, estadoChequeo, enRuta, sinCerrar, sinUbicacionReciente, limitesDe, etiquetaMetodo, textoDesglose, MINUTOS_SIN_UBICACION, explicarEnvio, reintentarEnvios, estadoPedido, esperaPermiso } from '../lib/calculos'
import { pesos, hora, horario, diaCorto, fechaHora, haceCuanto, plural, rangoCorto, sinAcentos, contiene } from '../utils/fmt'
import toast from '../utils/toast'

/* Ventas en ruta: lo que suben los teléfonos de los camiones (app cremeria-ruta).
   La ruta es una sucursal; el vehículo va aparte y cada jornada dice cuál salió. Solo consulta, salvo
   rutas, vehículos, el chequeo y reintentar envíos (funciones que revisan que sea administrador). */

const CENTRO_QRO = [20.5888, -100.3899]
// Cómo se entregó el ticket, tal como se lee en el renglón de la venta
const TICKET = { QR: 'ticket QR', IMPRESO: 'ticket impreso', REIMPRESO: 'ticket reimpreso', ENVIADO: 'ticket por WhatsApp', SIN_TICKET: 'sin ticket' }
const COLOR = { enRuta: '#B45309', cerrada: '#59636F', sinSenal: '#B42318', venta: '#146C34', cancelada: '#B42318' }
const TIPO_ENVIO = {
  CHEQUEO: 'Chequeo', JORNADA_INICIO: 'Salida', VENTA: 'Venta', CANCELACION: 'Cancelación', TICKET: 'Ticket',
  MERMA: 'Merma', UBICACIONES: 'Ubicaciones', JORNADA_CIERRE: 'Cierre',
  CARGA_PEDIDO: 'Revisión de la carga', PEDIDO_NO_ENTREGADO: 'Pedido no entregado',
}
const kilometros = (km) => (km == null ? '—' : `${Number(km).toLocaleString('es-MX')}\u00a0km`)
const nombreVehiculo = (v) => (v ? [v.numero_economico, v.placas].filter(Boolean).join(' · ') : '—')

function estadoDe(jornada, ahora) {
  if (!enRuta(jornada)) return { label: 'Cerrada', color: 'gray', normal: true, punto: COLOR.cerrada }
  if (sinCerrar(jornada, ahora)) return { label: `Sin cerrar desde el ${diaCorto(jornada.salida)}`, color: 'red', normal: false, punto: COLOR.sinSenal }
  if (sinUbicacionReciente(jornada, ahora)) {
    const desde = jornada.ultima_ubicacion_en ? haceCuanto(new Date(jornada.ultima_ubicacion_en).getTime(), ahora) : 'nunca'
    return { label: `Sin ubicación · ${desde}`, color: 'red', normal: false, punto: COLOR.sinSenal }
  }
  return { label: 'En ruta', color: 'amber', normal: true, punto: COLOR.enRuta }
}

// Encuadra el mapa solo cuando cambia `clave` (otra jornada, o llegó su recorrido): si se reencuadrara con
// cada punto nuevo, el mapa saltaría mientras alguien lo está moviendo.
function Encuadre({ limites, clave }) {
  const mapa = useMap()
  const ultimos = useRef(limites)
  useEffect(() => { ultimos.current = limites })
  useEffect(() => {
    const l = ultimos.current
    if (!l) return
    const [[s, o], [n, e]] = l
    // Sin animación: si se sale de la pantalla a media animación (pasa en celulares lentos), Leaflet
    // la terminaba sobre un mapa ya quitado y fallaba (_leaflet_pos).
    if (s === n && o === e) mapa.setView([s, o], 15, { animate: false })
    else mapa.fitBounds(l, { padding: [36, 36], maxZoom: 15, animate: false })
  }, [mapa, clave])
  return null
}

// En el teléfono un mapa que se arrastra con un dedo atrapa la página: al querer bajar se mueve el mapa.
// Ahí el mapa queda quieto hasta que se toca «Mover el mapa»; con dos dedos se puede acercar siempre.
const esTactil = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches
function ArrastreTactil({ activo }) {
  const mapa = useMap()
  useEffect(() => {
    if (!esTactil()) return
    if (activo) mapa.dragging.enable()
    else mapa.dragging.disable()
  }, [mapa, activo])
  return null
}

/* ── Mapa: dónde está cada camión y el recorrido de la jornada elegida ── */
function MapaRutas({ jornadas, elegida, onElegir, ahora }) {
  const [moviendo, setMoviendo] = useState(false)
  const tactil = esTactil()
  // Cada respuesta dice de qué jornada es: al elegir otra, useConsulta conserva la anterior mientras
  // carga, y sin esto se dibujaría (y encuadraría) el recorrido equivocado.
  const jornadaId = elegida?.jornada_id
  const recorrido = useConsulta(() => listarRecorrido(jornadaId).then(filas => ({ jornadaId, filas })), [jornadaId], { activo: !!jornadaId, enVivo: ['ruta_envios'] })
  const ventas = useConsulta(() => listarVentasDeJornada(jornadaId).then(filas => ({ jornadaId, filas })), [jornadaId], { activo: !!jornadaId, enVivo: ['ruta_envios'] })
  const deEsta = (consulta) => (consulta.datos?.jornadaId === jornadaId ? consulta.datos.filas : null)
  const puntos = deEsta(recorrido)
  const linea = (puntos ?? []).map(p => [p.lat, p.lng])
  const conVentas = (deEsta(ventas) ?? []).filter(v => Number.isFinite(v.lat))
  const posiciones = ultimaPorRuta(jornadas, elegida)

  const limites = limitesDe(linea.length ? [...linea, ...conVentas.map(v => [v.lat, v.lng])] : posiciones.map(j => [j.lat, j.lng]))
  const clave = `${jornadaId}|${puntos ? 'listo' : 'cargando'}|${linea.length > 0}|${posiciones.length}`

  // Sin un solo punto el mapa sería un cuadro grande que no dice nada
  const sinPuntos = !limites && (!jornadaId || !!puntos)

  return (
    <div className="card overflow-hidden">
      <div className="section-head">
        <div className="flex items-center gap-2 flex-wrap">
          <MapPin className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
          <span className="section-head-text"><strong>{elegida ? `${elegida.ruta} · ${elegida.chofer ?? '—'}` : 'Mapa'}</strong></span>
          {elegida && (
            <span style={{ fontSize: '.75rem', color: '#59636F' }}>
              {recorrido.error ? `Error: ${recorrido.error.message}` : !puntos ? 'Cargando…' : linea.length ? `${plural(linea.length, 'punto')}, ${plural(conVentas.length, 'venta')}` : 'Sin recorrido'}
            </span>
          )}
        </div>
      </div>
      {sinPuntos ? (
        <p className="px-5 py-4 text-sm" style={{ color: '#59636F' }}>El mapa sale cuando el teléfono del chofer manda su ubicación. Si no sale, revisa que la tenga encendida.</p>
      ) : <>
      <div style={{ height: tactil ? 300 : 380, position: 'relative' }} role="region" aria-label="Mapa de los camiones">
        <MapContainer center={CENTRO_QRO} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom={false}>
          <TileLayer attribution="&copy; OpenStreetMap" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
          <Encuadre limites={limites} clave={clave} />
          <ArrastreTactil activo={moviendo} />
          {linea.length > 1 && <Polyline positions={linea} pathOptions={{ color: COLOR.enRuta, weight: 4, opacity: 0.75 }} />}
          {conVentas.map(v => (
            <CircleMarker key={v.id} center={[v.lat, v.lng]} radius={6}
              pathOptions={{ color: '#fff', weight: 2, fillColor: v.estado === 'CANCELADA' ? COLOR.cancelada : COLOR.venta, fillOpacity: 1 }}>
              <Etiqueta>{`${v.folio.split('-').pop()} · ${hora(v.fecha)} · ${pesos(v.total_centavos)}${v.estado === 'CANCELADA' ? ' · cancelada' : ''}`}</Etiqueta>
            </CircleMarker>
          ))}
          {posiciones.map(j => {
            const est = estadoDe(j, ahora)
            const actual = j.jornada_id === elegida?.jornada_id
            return (
              <CircleMarker key={j.jornada_id} center={[j.lat, j.lng]} radius={actual ? 11 : 8}
                pathOptions={{ color: '#fff', weight: 3, fillColor: est.punto, fillOpacity: 1 }}
                eventHandlers={{ click: () => onElegir(j.jornada_id) }}>
                <Etiqueta>{`${j.ruta} · ${j.vehiculo ?? ''} · ${j.chofer ?? '—'} · ${est.label}`}</Etiqueta>
              </CircleMarker>
            )
          })}
        </MapContainer>
        {tactil && (
          <button type="button" onClick={() => setMoviendo(m => !m)} aria-pressed={moviendo}
            className="mapa-mover">
            {moviendo ? 'Listo' : 'Mover el mapa'}
          </button>
        )}
      </div>
      <div className="flex flex-wrap gap-x-5 gap-y-1 px-5 py-3 text-xs" style={{ color: '#59636F', borderTop: '1px solid #E6DED6' }}>
        {[[COLOR.enRuta, 'En ruta'], [COLOR.sinSenal, `Sin ubicación (+${MINUTOS_SIN_UBICACION} min)`], [COLOR.cerrada, 'Cerrada'], [COLOR.venta, 'Venta'], [COLOR.cancelada, 'Cancelada']].map(([c, t]) => (
          <span key={t} className="flex items-center gap-1.5"><span style={{ width: 10, height: 10, borderRadius: '50%', background: c, display: 'inline-block' }} />{t}</span>
        ))}
      </div>
      </>}
    </div>
  )
}

/* ── Chequeo del vehículo de una jornada: lo que falló, con comentario y foto ── */
function ChequeoJornada({ jornada }) {
  const est = estadoChequeo(jornada)
  const { datos: chequeo, cargando, error, recargar } = useConsulta(() => obtenerChequeo(jornada.chequeo_id), [jornada.chequeo_id], { activo: !!jornada.chequeo_id })
  const fallas = (chequeo?.respuestas ?? []).filter(r => r.estado === 'MAL').sort((a, b) => Number(b.critico) - Number(a.critico))

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <p className="text-[0.8125rem] font-semibold" style={{ color: '#59636F' }}>Chequeo del vehículo</p>
        <Badge label={est.label} color={est.color} />
      </div>
      {!jornada.chequeo_id ? (
        <p className="text-sm" style={{ color: '#59636F' }}>El vehículo salió sin chequeo registrado.</p>
      ) : (
        <>
          <AvisoError error={error} onReintentar={recargar} />
          {cargando ? <SkeletonTableRows rows={2} /> : chequeo && (
            <>
              <p className="text-xs mb-2" style={{ color: '#59636F' }}>
                {[chequeo.quien?.nombre_completo, fechaHora(chequeo.fecha), chequeo.kilometraje != null && kilometros(chequeo.kilometraje), `${plural(chequeo.respuestas.length, 'punto')} revisado${chequeo.respuestas.length === 1 ? '' : 's'}`].filter(Boolean).join(' · ')}
              </p>
              {fallas.length === 0 ? (
                <p className="text-sm" style={{ color: '#146C34' }}>Todos los puntos bien.</p>
              ) : (
                <ul className="space-y-1.5">
                  {fallas.map(r => (
                    <li key={r.id} className="rounded-xl px-3 py-2 flex items-center justify-between gap-3" style={{ background: r.critico ? 'rgba(180,35,24,.10)' : 'rgba(201,138,20,.08)' }}>
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold" style={{ color: r.critico ? '#B42318' : '#20242A' }}>{r.punto}{r.critico ? ' · crítico' : ''}</span>
                        {r.comentario && <span className="block text-xs" style={{ color: '#59636F' }}>{r.comentario}</span>}
                      </span>
                      {r.foto_url && (
                        <a href={r.foto_url} target="_blank" rel="noreferrer" className="action-btn flex-shrink-0" title="Ver foto" aria-label={`Ver foto de ${r.punto}`}>
                          <Camera className="w-4 h-4" />
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              )}
              {chequeo.notas && <p className="text-xs mt-2" style={{ color: '#59636F' }}>Notas: {chequeo.notas}</p>}
            </>
          )}
        </>
      )}
    </div>
  )
}

/* ── Detalle de una jornada: liquidación, chequeo, merma y ventas ──── */
function DetalleJornada({ jornada, onClose, alCambiar, resaltar = null }) {
  const { datos: ventas, cargando, error, recargar } = useConsulta(() => listarVentasDeJornada(jornada.jornada_id), [jornada.jornada_id], { enVivo: ['ruta_envios'] })
  // El chofer no cancela en el teléfono: si una venta salió mal, se cancela aquí con su motivo
  const [cancelando, setCancelando] = useState(null)
  const [motivo, setMotivo] = useState('')
  const [guardando, setGuardando] = useState(false)
  async function cancelar(v) {
    setGuardando(true)
    try {
      await cancelarVentaRuta(v.id, motivo)
      toast.success(`Venta ${v.folio.split('-').pop()} cancelada. La mercancía regresó al camión.`)
      setCancelando(null); setMotivo(''); recargar(); alCambiar?.()
    } catch (e) { toast.error(e.message) } finally { setGuardando(false) }
  }
  const mermas = useConsulta(() => listarMermasDeJornada(jornada.jornada_id), [jornada.jornada_id], { enVivo: ['ruta_envios'] })
  const cerrada = !enRuta(jornada)
  const est = estadoDe(jornada, Date.now())
  const recorridoKm = jornada.km_cierre != null && jornada.km_salida != null ? jornada.km_cierre - jornada.km_salida : null

  return (
    <Modal
      onClose={onClose}
      maxWidth="lg"
      header={
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-bold" style={{ color: '#20242A' }}>{jornada.ruta}</h3>
            <Badge label={est.label} color={est.color} />
          </div>
          <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>{jornada.vehiculo} · {diaCorto(jornada.salida)}</p>
        </div>
      }
    >
      <div className="p-6 space-y-4">
        {/* Lo primero que se busca al revisar un cierre: si el chofer entregó completo */}
        {cerrada && (
          <div className="rounded-2xl overflow-hidden" style={{ border: '1px solid #E6DED6' }}>
            {[
              ['Debía entregar', pesos(jornada.efectivo_esperado_centavos)],
              // Si el almacén lo contó billete por billete en el teléfono, con qué se entregó
              ['Entregó', pesos(jornada.efectivo_contado_centavos), textoDesglose(jornada.efectivo_desglose)],
            ].map(([t, v, desglose]) => (
              <div key={t} className="flex items-center justify-between gap-3 px-4 py-3" style={{ borderBottom: '1px solid #E6DED6' }}>
                <span className="min-w-0">
                  <span className="block text-sm" style={{ color: '#59636F' }}>{t}</span>
                  {desglose && <span className="block text-xs mt-0.5" style={{ color: '#59636F' }}>{desglose}</span>}
                </span>
                <span className="text-sm font-semibold flex-shrink-0" style={{ color: '#20242A' }}>{v}</span>
              </div>
            ))}
            <div className="flex items-center justify-between px-4 py-3.5" style={{ background: jornada.a_cargo_centavos ? 'rgba(180,35,24,.08)' : 'rgba(21,128,61,.08)' }}>
              <span className="text-sm font-bold" style={{ color: '#20242A' }}>A cargo del chofer</span>
              <span className="text-base font-bold" style={{ color: jornada.a_cargo_centavos ? '#B42318' : '#146C34' }}>
                {jornada.a_cargo_centavos ? pesos(jornada.a_cargo_centavos) : jornada.diferencia_centavos > 0 ? `Sobraron ${pesos(jornada.diferencia_centavos)}` : 'Sin diferencias'}
              </span>
            </div>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <InfoCell label="Chofer" value={jornada.chofer ?? '—'} center />
          <InfoCell label="Salió" value={hora(jornada.salida)} center />
          <InfoCell label="Cerró" value={cerrada ? hora(jornada.cierre) : '—'} center />
          <InfoCell label="Fondo" value={pesos(jornada.fondo_centavos)} center />
          <InfoCell label="Vendido" value={pesos(jornada.vendido_centavos)} center bold />
          <InfoCell label="Ventas" value={`${jornada.ventas}${jornada.canceladas ? ` · ${jornada.canceladas} canc.` : ''}`} center />
          <InfoCell label="Km al salir" value={kilometros(jornada.km_salida)} center />
          <InfoCell label="Km al cerrar" value={kilometros(jornada.km_cierre)} center />
          <InfoCell label="Recorrió" value={recorridoKm == null ? '—' : recorridoKm < 0 ? 'Revisa los km' : kilometros(recorridoKm)} center />
        </div>

        <ChequeoJornada jornada={jornada} />

        {(mermas.datos ?? []).length > 0 && (
          <div>
            <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: '#59636F' }}>
              Merma ({pesos(mermas.datos.reduce((s, m) => s + (m.deshecha ? 0 : m.importe_centavos ?? 0), 0))})
            </p>
            <ul className="space-y-1.5">
              {mermas.datos.map(m => (
                <li key={m.id} className="rounded-xl px-3 py-2 flex items-center justify-between gap-3" style={{ background: 'rgba(201,138,20,.08)' }}>
                  <span className="min-w-0">
                    <span className="block text-sm font-semibold min-w-0 wrap-break-word" style={{ color: '#20242A' }}>{m.cantidad}{m.unidad === 'KG' ? ' kg' : ''} · {m.descripcion ?? 'Producto'}</span>
                    <span className="block text-xs" style={{ color: '#59636F' }}>{hora(m.fecha)} · {m.deshecha ? 'Deshecha: fue un error' : m.motivo}</span>
                  </span>
                  <span className={`text-sm font-bold flex-shrink-0 ${m.deshecha ? 'line-through' : ''}`} style={{ color: m.deshecha ? '#59636F' : '#8A5100', fontVariantNumeric: 'tabular-nums' }}>
                    {m.importe_centavos != null ? pesos(m.importe_centavos) : '—'}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div>
          <p className="text-[0.8125rem] font-semibold mb-2" style={{ color: '#59636F' }}>Ventas</p>
          <AvisoError error={error} onReintentar={recargar} />
          {cargando ? <SkeletonTableRows rows={3} /> : (ventas ?? []).length === 0 ? (
            <p className="text-sm" style={{ color: '#59636F' }}>Todavía no hay ventas en esta jornada.</p>
          ) : (
            <ul className="space-y-1.5" style={{ maxHeight: 320, overflowY: 'auto' }}>
              {ventas.map(v => (
                <li key={v.id} ref={v.folio === resaltar ? (el) => el?.scrollIntoView({ block: 'center' }) : undefined} className="rounded-xl px-3 py-2" style={{ background: v.estado === 'CANCELADA' ? 'rgba(180,35,24,.08)' : '#F6F2EE', outline: v.folio === resaltar ? '3px solid #B45309' : undefined }}>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>
                      {v.folio.split('-').pop()} · {hora(v.fecha)}
                    </span>
                    <span className="text-sm font-bold" style={{ color: v.estado === 'CANCELADA' ? '#B42318' : '#20242A', fontVariantNumeric: 'tabular-nums', textDecoration: v.estado === 'CANCELADA' ? 'line-through' : 'none' }}>
                      {pesos(v.total_centavos)}
                    </span>
                  </div>
                  <p className="text-xs mt-0.5" style={{ color: '#59636F' }}>
                    {[etiquetaMetodo(v.metodo), v.ticket ? TICKET[v.ticket] ?? `ticket ${v.ticket}` : 'ticket pendiente', (v.detalle ?? []).map(r => `${r.cantidad}${r.unidad === 'KG' ? ' kg' : ''} ${r.descripcion}`).join(', ')].filter(Boolean).join(' · ')}
                  </p>
                  {v.estado === 'CANCELADA' && <p className="text-xs mt-0.5 font-semibold" style={{ color: '#B42318' }}>Cancelada{v.motivo_cancelacion ? `: ${v.motivo_cancelacion}` : ''}</p>}
                  {v.estado !== 'CANCELADA' && cancelando !== v.id && (
                    <button type="button" onClick={() => { setCancelando(v.id); setMotivo('') }} className="mt-1 text-xs font-semibold inline-flex items-center gap-1 min-h-[32px]" style={{ color: '#B42318' }}>
                      <Ban className="w-3.5 h-3.5" aria-hidden="true" /> Cancelar venta
                    </button>
                  )}
                  {cancelando === v.id && (
                    <form className="mt-2 space-y-2" onSubmit={e => { e.preventDefault(); if (motivo.trim()) cancelar(v) }}>
                      <label className="block text-xs font-semibold" style={{ color: '#20242A' }} htmlFor={`motivo-${v.id}`}>¿Por qué se cancela? La mercancía regresa al camión.</label>
                      <input id={`motivo-${v.id}`} className="input-field w-full" autoFocus value={motivo} onChange={e => setMotivo(e.target.value)} placeholder="Ej. Cobró de más, el cliente la regresó" maxLength={200} />
                      <div className="flex gap-2 justify-end">
                        <button type="button" className="btn-secondary" onClick={() => setCancelando(null)}>No cancelar</button>
                        <button type="submit" className="btn-primary" style={{ background: '#B42318' }} disabled={!motivo.trim() || guardando}>{guardando ? 'Cancelando…' : 'Cancelar venta'}</button>
                      </div>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="px-6 py-4 flex justify-end" style={{ borderTop: '1px solid #E6DED6' }}>
        <button onClick={onClose} className="btn-primary">Cerrar</button>
      </div>
    </Modal>
  )
}

/* ── Envíos que no se pudieron pasar a sus tablas: están guardados, se corrige y se reintenta ── */
function EnviosConError() {
  const { datos, error, recargar } = useConsulta(listarEnviosConError, [], { enVivo: ['ruta_envios'] })
  const [reintentando, setReintentando] = useState(null)
  const [avance, setAvance] = useState(null) // «3 de 40» mientras se reintentan todos
  const envios = datos ?? []
  const vistos = usePorPartes(envios, 3)
  if (error?.codigo === 'SIN_TABLAS' || (!error && envios.length === 0)) return null

  const reintentar = async (envio) => {
    setReintentando(envio.id)
    try {
      const r = await reprocesarEnvio(envio.id)
      if (r?.estado === 'PROCESADO') toast.success('Envío procesado', TIPO_ENVIO[envio.tipo] ?? envio.tipo)
      else toast.error('Sigue con error', r?.error ?? '')
      recargar()
    } catch (e) {
      toast.error('No se pudo reintentar', e.message)
    } finally {
      setReintentando(null)
    }
  }

  const reintentarTodos = async () => {
    setAvance('…')
    const { pasaron, siguen, sinIntentar, error: fallo } = await reintentarEnvios(envios, reprocesarEnvio, (n, total) => setAvance(`${n} de ${total}`))
    setAvance(null)
    recargar()
    const cuenta = [pasaron > 0 && `${plural(pasaron, 'envío')} ya ${pasaron === 1 ? 'pasó' : 'pasaron'}`, siguen > 0 && `${siguen} ${siguen === 1 ? 'sigue' : 'siguen'} con error`,
      sinIntentar > 0 && `${sinIntentar} sin intentar`].filter(Boolean).join(' · ')
    if (fallo) toast.error('No se pudo terminar', `${cuenta}. ${fallo.message}`)
    else if (siguen) toast.error(pasaron ? 'Algunos siguen con error' : 'Siguen con error', `${cuenta}. Corrige lo que dice cada uno.`)
    else toast.success('Listo', cuenta)
  }

  return (
    <div className="card overflow-hidden" style={{ borderColor: 'rgba(180,35,24,.45)' }}>
      <div className="section-head">
        <div className="flex items-center gap-2 flex-wrap">
          <AlertTriangle className="w-4 h-4 flex-shrink-0" style={{ color: '#B42318' }} aria-hidden="true" />
          <span className="section-head-text"><strong>{envios.length > 1 ? `${envios.length}${envios.length >= MAX_ENVIOS ? ' o más' : ''} envíos con error` : 'Envíos con error'}</strong></span>
          <span style={{ fontSize: '.75rem', color: '#59636F' }}>Llegaron de los teléfonos pero no se pudieron registrar. Están guardados: corrige lo que falta y reintenta.</span>
        </div>
        {envios.length > 1 && (
          <button onClick={reintentarTodos} disabled={!!avance || !!reintentando} className="btn-secondary flex-shrink-0 flex items-center gap-1.5">
            <RotateCcw className={`w-4 h-4 ${avance ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span aria-live="polite">{avance ? `Reintentando ${avance}` : 'Reintentar todos'}</span>
          </button>
        )}
      </div>
      <AvisoError error={error} onReintentar={recargar} />
      <ul style={{ maxHeight: 360, overflowY: 'auto' }}>
        {vistos.visibles.map(e => {
          const x = explicarEnvio(e.error)
          return (
            <li key={e.id} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 px-5 py-2.5" style={{ borderTop: '1px solid #E6DED6' }}>
              <span className="min-w-0">
                <span className="block text-sm font-semibold" style={{ color: '#20242A' }}>{TIPO_ENVIO[e.tipo] ?? e.tipo} · {e.sucursal?.nombre ?? '—'}</span>
                <span className="block text-xs" style={{ color: '#B42318' }}>{x.que}</span>
                <span className="block text-xs font-semibold" style={{ color: '#20242A' }}>Qué hacer: {x.hacer}</span>
                <span className="block text-xs" style={{ color: '#59636F' }}>
                  Creado {fechaHora(e.creado_en)} · {plural(e.intentos, 'intento')}{x.conocido ? <> · <span title="Detalle para soporte">detalle: {e.error}</span></> : null}
                </span>
              </span>
              <button onClick={() => reintentar(e)} disabled={!!avance || reintentando === e.id} className="btn-secondary flex-shrink-0 flex items-center gap-1.5" aria-label={`Reintentar ${TIPO_ENVIO[e.tipo] ?? e.tipo} de ${e.sucursal?.nombre ?? 'la ruta'}`}>
                <RotateCcw className={`w-4 h-4 ${reintentando === e.id ? 'animate-spin' : ''}`} aria-hidden="true" />
                {reintentando === e.id ? 'Reintentando…' : 'Reintentar'}
              </button>
            </li>
          )
        })}
        {vistos.pieza.faltan > 0 && <li className="px-5 py-1" style={{ borderTop: '1px solid #E6DED6' }}><VerMas {...vistos.pieza} /></li>}
      </ul>
    </div>
  )
}

/* ── Jornadas: camiones del periodo, en el mapa y en la tabla ──── */
const dinero = (centavos) => centavos == null ? '' : (centavos / 100).toFixed(2)

// Cierre de cada camión a Excel: lo que se revisa al final del día o de la semana.
function exportarJornadas(jornadas, ahora, archivo, detalle) {
  descargarExcel(jornadas.map(j => ({
    ruta: j.ruta ?? '', vehiculo: j.vehiculo ?? '', chofer: j.chofer ?? '',
    salida: j.salida ? new Date(j.salida) : '', cierre: j.cierre ? new Date(j.cierre) : '',
    estado: estadoDe(j, ahora).label, chequeo: estadoChequeo(j).label, fallas_chequeo: j.chequeo_fallas ?? '',
    km_salida: j.km_salida ?? '', km_cierre: j.km_cierre ?? '',
    km_recorridos: j.km_salida != null && j.km_cierre != null ? j.km_cierre - j.km_salida : '',
    ventas: j.ventas ?? 0, canceladas: j.canceladas ?? 0, vendido: dinero(j.vendido_centavos),
    fondo: dinero(j.fondo_centavos), efectivo_esperado: dinero(j.efectivo_esperado_centavos),
    efectivo_contado: dinero(j.efectivo_contado_centavos), a_cargo_chofer: dinero(j.a_cargo_centavos),
    diferencia: dinero(j.diferencia_centavos), mermas: j.mermas ?? 0, merma: dinero(j.merma_centavos),
  })), archivo, 'Jornadas de los camiones', detalle)
}

function Jornadas({ rutas, cargandoRutas }) {
  const navigate = useNavigate()
  const periodo = usePeriodo('hoy', 'rutas')
  const { dateFrom, dateTo, desde, hasta } = periodo
  const [sucursalId, setSucursalId] = useEstadoSesion('rutas:ruta', '')
  const [elegidaId, setElegidaId] = useState(null)
  const [detalle, setDetalle] = useState(null)
  const [resaltar, setResaltar] = useState(null)
  const [ahora, setAhora] = useState(Date.now)
  // Buscar una venta por su folio: el chofer enseña el código de barras y el escáner lo escribe aquí
  const [folio, setFolio] = useState('')
  const [hallazgos, setHallazgos] = useState(null)
  const [buscando, setBuscando] = useState(false)
  async function buscarFolio(e) {
    e.preventDefault()
    if (!folio.trim()) return
    setBuscando(true)
    try {
      const res = await buscarVentaRuta(folio)
      if (res.length === 1 && res[0].jornada) { setResaltar(res[0].folio); setDetalle(res[0].jornada); setHallazgos(null) }
      else setHallazgos(res)
    } catch (err) { toast.error(err.message) } finally { setBuscando(false) }
  }

  const { datos, cargando, actualizando, error, recargar } = useConsulta(
    () => listarJornadas({ desde, hasta, sucursalId: sucursalId || undefined }),
    [desde, hasta, sucursalId],
    { enVivo: ['ruta_envios'] },
  )
  // La nube va junto al título, que lo dibuja la pantalla de afuera
  const [lugarEstado, setLugarEstado] = useState(null)
  useEffect(() => { setLugarEstado(document.getElementById('estado-rutas')) }, [])
  // "Sin ubicación hace X min" cambia aunque no llegue nada nuevo
  useEffect(() => {
    const reloj = setInterval(() => setAhora(Date.now()), 30000)
    return () => clearInterval(reloj)
  }, [])
  useEscapeKey(() => { setDetalle(null); setResaltar(null) })

  const jornadas = useMemo(() => datos ?? [], [datos])
  const r = useMemo(() => resumenJornadas(jornadas, ahora), [jornadas, ahora])
  const ch = useMemo(() => resumenChequeos(jornadas), [jornadas])
  const sinSenal = jornadas.filter(j => sinUbicacionReciente(j, ahora)).length
  const enPagina = usePaginas(jornadas)
  const elegida = jornadas.find(j => j.jornada_id === elegidaId) ?? jornadas.find(enRuta) ?? jornadas[0] ?? null
  const estadoKpi = cargando ? 'cargando' : datos === undefined ? 'error' : null

  const opcionesRuta = [{ valor: '', texto: 'Todas las rutas' }, ...rutas.map(ru => ({ valor: ru.sucursal_id, texto: ru.nombre }))]

  return (
    <>
      {lugarEstado && createPortal(<EnVivo actualizando={actualizando} error={error} />, lugarEstado)}
      <div className="barra-filtros">
        <FiltroPeriodo periodo={periodo} />
        <Selector value={sucursalId} onChange={setSucursalId} opciones={opcionesRuta} etiqueta="Ruta" icono={Route} />
      </div>

      <form role="search" aria-label="Buscar una venta de ruta" onSubmit={buscarFolio} className="mb-4" style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <label style={{ flex: '1 1 0', minWidth: 0 }}>
          <span className="sr-only">Buscar una venta por folio</span>
          <input className="input-field w-full" value={folio} onChange={e => { setFolio(e.target.value); setHallazgos(null) }} placeholder="Buscar venta por folio" autoComplete="off" autoCapitalize="characters" spellCheck={false} enterKeyHint="search" />
        </label>
        <button type="submit" className="btn-secondary" disabled={buscando || !folio.trim()}>{buscando ? 'Buscando…' : 'Buscar'}</button>
        <div role="status" className="empty:hidden" style={{ flexBasis: '100%' }}>
          {hallazgos && (hallazgos.length === 0
            ? <p className="text-sm">No hay ninguna venta de ruta con ese folio.</p>
            : <ul style={{ display: 'grid', gap: 6 }}>
                {hallazgos.map(h => (
                  <li key={h.id}><button type="button" className="lista-movil-fila" disabled={!h.jornada} onClick={() => { setResaltar(h.folio); setDetalle(h.jornada) }}>
                    <span className="font-semibold">{h.folio}</span>&nbsp;· {pesos(h.total_centavos)}{h.estado === 'CANCELADA' ? ' · Cancelada' : ''}{h.jornada ? ` · ${h.jornada.ruta}` : ''}
                  </button></li>
                ))}
              </ul>)}
        </div>
      </form>

      <KpiBar estado={estadoKpi} items={[
        { icon: Navigation, label: 'En ruta ahora', value: r.enRuta, good: r.enRuta > 0 && !sinSenal && !r.sinCerrar, alert: sinSenal > 0 || r.sinCerrar > 0,
          sub: [
            r.sinCerrar && `${r.sinCerrar} sin cerrar`,
            sinSenal && `${sinSenal} sin ubicación`,
          ].filter(Boolean).join(', ') || (r.enRuta ? 'con ubicación' : 'ninguno') },
        { icon: ShoppingCart, label: 'Vendido', value: pesos(r.vendido), sub: `${plural(r.ventas, 'venta')}${r.merma ? ` · merma ${pesos(r.merma)}` : ''}` },
        { icon: ClipboardCheck, label: 'Chequeos', value: r.jornadas - ch.criticos - ch.conFallas - ch.sinChequeo, alert: ch.criticos > 0, good: r.jornadas > 0 && !ch.criticos && !ch.sinChequeo,
          sub: [ch.criticos && `${ch.criticos} con falla crítica`, ch.conFallas && `${ch.conFallas} con fallas`, ch.sinChequeo && `${ch.sinChequeo} sin chequeo`].filter(Boolean).join(', ') || (r.jornadas ? 'todos bien' : '—') },
        { icon: AlertTriangle, label: 'A cargo de choferes', value: pesos(r.aCargo), alert: r.aCargo > 0, good: r.aCargo === 0 && r.jornadas > r.enRuta,
          sub: r.conCargo ? plural(r.conCargo, 'jornada') : '—' },
      ]} />

      <AvisoError error={error} onReintentar={recargar} />
      <div id="ver-envios" className="empty:hidden"><EnviosConError /></div>

      {!cargando && !error && jornadas.length === 0 ? (
        <div className="card">
          {rutas.length === 0 && !cargandoRutas ? (
            <EmptyState icon={Route} title="Todavía no hay rutas" subtitle="Da de alta tus vehículos y rutas: los camiones aparecen aquí en cuanto el chofer inicia su día en la app.">
              <button type="button" className="btn-primary mt-3" onClick={() => navigate('/guia#primeros-pasos')}><BookOpen className="w-4 h-4" /> Ver los primeros pasos</button>
            </EmptyState>
          ) : (
            <EmptyState icon={Truck} title="Sin jornadas en este periodo" subtitle="Cada camión aparece aquí en cuanto el chofer inicia su día en la app. Prueba con otra fecha o periodo." />
          )}
        </div>
      ) : (
        <div className="space-y-5">
          {jornadas.length > 0 && <div id="ver-mapa"><MapaRutas jornadas={jornadas} elegida={elegida} onElegir={setElegidaId} ahora={ahora} /></div>}

          {cargando ? <SkeletonTableRows /> : jornadas.length > 0 && (
            <div className="card overflow-hidden" data-recorrido="jornadas" id="ver-jornadas">
              <div className="section-head">
                <div className="flex items-center gap-2 flex-wrap">
                  <Truck className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
                  <span className="section-head-text"><strong>Jornadas</strong></span>
                  <span style={{ fontSize: '.75rem', color: '#59636F' }}>{rangoCorto(dateFrom, dateTo)}</span>
                </div>
                <BotonExportar onClick={() => exportarJornadas(jornadas, ahora, `jornadas_${dateFrom}_${dateTo}`, rangoCorto(dateFrom, dateTo))} />
              </div>

              <ul className="sm:hidden lista-movil">
                {enPagina.visibles.map(j => {
                  const est = estadoDe(j, ahora)
                  const chq = estadoChequeo(j)
                  return (
                    <li key={j.jornada_id}>
                      <button type="button" onClick={() => setDetalle(j)} className="lista-movil-fila" aria-label={`Ver jornada de ${j.ruta}, ${j.chofer ?? ''}: ${est.label}, vendido ${pesos(j.vendido_centavos)}${j.a_cargo_centavos > 0 ? `, debe ${pesos(j.a_cargo_centavos)}` : ''}${chq.normal ? '' : `, ${chq.label}`}`}>
                        <span className="flex items-center justify-between gap-3">
                          <span className="text-sm font-semibold min-w-0 wrap-break-word" style={{ color: '#20242A' }}>{j.ruta} · {j.chofer ?? '—'}</span>
                          <span className="text-sm font-semibold flex-shrink-0" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{pesos(j.vendido_centavos)}</span>
                        </span>
                        <span className="flex items-center justify-between gap-3 mt-1">
                          <span className="text-xs truncate" style={{ color: '#59636F' }}>{diaCorto(j.salida)} · {horario(j.salida, j.cierre)} · {j.vehiculo?.split(' · ')[0]}</span>
                          <Estado label={est.label} color={est.color} normal={est.normal} />
                          <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#CFC5BB' }} aria-hidden="true" />
                        </span>
                        {(!chq.normal || j.a_cargo_centavos > 0) && (
                          <span className="flex flex-wrap gap-1.5 mt-1">
                            {j.a_cargo_centavos > 0 && <Badge label={`Debe ${pesos(j.a_cargo_centavos)}`} color="red" />}
                            {!chq.normal && <Badge label={chq.label} color={chq.color} />}
                          </span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>

              <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de jornadas">
                <table className="table-modern">
                  <thead>
                    <tr>
                      <th>Ruta</th>
                      <th>Chofer</th>
                      <th>Horario</th>
                      <th>Estado</th>
                      <th className="hidden lg:table-cell">Chequeo</th>
                      <th>Vendido</th>
                      <th className="hidden md:table-cell">A cargo</th>
                      <th>Ver</th>
                    </tr>
                  </thead>
                  <tbody>
                    {enPagina.visibles.map(j => {
                      const est = estadoDe(j, ahora)
                      const chq = estadoChequeo(j)
                      const actual = j.jornada_id === elegida?.jornada_id
                      return (
                        <tr key={j.jornada_id} style={actual ? { background: '#FFF1E5' } : undefined}>
                          <td>
                            <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{j.ruta}</p>
                            <p className="text-xs" style={{ color: '#59636F' }}>{j.vehiculo}</p>
                          </td>
                          <td><span className="text-sm" style={{ color: '#59636F' }}>{j.chofer ?? '—'}</span></td>
                          <td className="whitespace-nowrap" title={`Salió ${fechaHora(j.salida)}`}>
                            <p className="text-xs font-medium" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{horario(j.salida, j.cierre)}</p>
                            <p className="text-xs" style={{ color: '#59636F' }}>{diaCorto(j.salida)}</p>
                          </td>
                          <td><Estado label={est.label} color={est.color} normal={est.normal} /></td>
                          <td className="hidden lg:table-cell"><Estado label={chq.label} color={chq.color} normal={chq.normal} /></td>
                          <td>
                            <p className="text-sm font-semibold" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{pesos(j.vendido_centavos)}</p>
                            <p className="text-xs" style={{ color: '#59636F' }}>{plural(j.ventas, 'venta')}{j.canceladas ? ` · ${j.canceladas} canc.` : ''}</p>
                            {j.merma_centavos > 0 && <p className="text-xs" style={{ color: '#8A5100' }}>merma {pesos(j.merma_centavos)}</p>}
                          </td>
                          <td className="hidden md:table-cell">
                            {enRuta(j)
                              ? <span className="text-sm" style={{ color: '#59636F' }}>—</span>
                              : j.a_cargo_centavos
                                ? <span className="text-sm font-semibold" style={{ color: '#B42318' }}>{pesos(j.a_cargo_centavos)}</span>
                                : <span className="text-sm" style={{ color: '#146C34' }}>Cuadró</span>}
                          </td>
                          <td>
                            <div className="flex gap-1">
                              <button onClick={() => setElegidaId(j.jornada_id)} className="action-btn" title="Ver en el mapa" aria-label={`Ver en el mapa ${j.ruta}`} aria-pressed={actual}>
                                <MapPin className="w-4 h-4" />
                              </button>
                              <button onClick={() => setDetalle(j)} className="action-btn" title="Ver ventas, chequeo y dinero entregado" aria-label={`Ver jornada de ${j.ruta}`}>
                                <Eye className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <Pagination {...enPagina.pieza} />
            </div>
          )}
        </div>
      )}

      {detalle && <DetalleJornada jornada={jornadas.find(j => j.jornada_id === detalle.jornada_id) ?? detalle} alCambiar={recargar} resaltar={resaltar} onClose={() => { setDetalle(null); setResaltar(null) }} />}
    </>
  )
}

/* ── Alta o cambio de una ruta (es una sucursal) ──── */
function FormRuta({ ruta, rutas, vehiculos, onClose, onGuardado }) {
  const { sucursales } = useSucursales()
  const nueva = !ruta
  const [form, setForm] = useState(() => ({
    // '' = crear una sucursal nueva para la ruta
    sucursalId: ruta?.sucursal_id ?? '',
    nombre: ruta?.nombre ?? '',
    prefijo: ruta?.prefijo ?? '',
    vehiculoId: ruta?.vehiculo_id ?? '',
    activo: ruta?.activo ?? true,
  }))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  // «Ruta nueva» es lo normal; convertir una tienda solo se ofrece con las que no tienen cajas.
  const [convertir, setConvertir] = useState(false)
  const [conCajas, setConCajas] = useState(null)
  useEffect(() => {
    if (nueva) sucursalesConCajas().then(setConCajas)
  }, [nueva])
  const libres = sucursales.filter(s => !s.es_almacen && s.activo !== false
    && !rutas.some(ru => ru.sucursal_id === s.id) && !(conCajas?.has(s.id)))
  const cambiar = (campo) => (valor) => { setForm(f => ({ ...f, [campo]: valor })); setError('') }
  const elegirModo = (aConvertir) => {
    setConvertir(aConvertir)
    setForm(f => ({ ...f, sucursalId: aConvertir ? (libres[0]?.id ?? '') : '' }))
    setError('')
  }
  const tiendaElegida = sucursales.find(s => s.id === form.sucursalId)
  // Si se eligió una tienda antes de saber cuáles tienen cajas, y resulta que tiene, se cambia por una libre.
  useEffect(() => {
    if (convertir && form.sucursalId && !libres.some(s => s.id === form.sucursalId)) {
      setForm(f => ({ ...f, sucursalId: libres[0]?.id ?? '' }))
    }
  }, [convertir, conCajas]) // eslint-disable-line react-hooks/exhaustive-deps

  const guardar = async () => {
    if (convertir && !form.sucursalId) return setError('No hay tiendas sin cajas para convertir. Elige «Ruta nueva».')
    if (!form.sucursalId && !form.nombre.trim()) return setError('Escribe el nombre de la ruta, por ejemplo «Ruta Centro».')
    if (!/^[A-Z0-9]{2,10}$/i.test(form.prefijo.trim())) return setError('El prefijo lleva de 2 a 10 letras o números, sin espacios. Ejemplo: RCENTRO')
    setGuardando(true)
    try {
      await guardarRuta(form)
      toast.success(nueva ? 'Ruta agregada' : 'Ruta actualizada', form.nombre.trim() || tiendaElegida?.nombre || ruta?.nombre)
      onGuardado()
    } catch (e) {
      const m = e.message ?? ''
      setError(m.includes('cajas de escritorio')
        ? `${tiendaElegida?.nombre ?? 'Esa tienda'} tiene computadoras de caja, así que no puede ser ruta. Elige «Ruta nueva» arriba.`
        : m)
      setGuardando(false)
    }
  }

  return (
    <Modal title={nueva ? 'Agregar ruta' : `Editar ${ruta.nombre}`} onClose={onClose}>
      <div className="p-6 space-y-4">
        {nueva && (
          <div>
            <p className="text-sm font-semibold mb-2" style={{ color: '#20242A' }}>¿Qué quieres hacer?</p>
            <div className="grid gap-2">
              {[
                { valor: false, titulo: 'Ruta nueva', texto: 'Lo normal: se crea una ruta (camión) desde cero, con su propio inventario.' },
                { valor: true, titulo: 'Convertir una tienda que ya existe', texto: 'Solo para una tienda sin computadoras de caja que ahora será un camión.' },
              ].map(o => (
                <button key={String(o.valor)} type="button" onClick={() => elegirModo(o.valor)} aria-pressed={convertir === o.valor}
                  className="text-left rounded-xl p-3 border-2 transition-colors"
                  style={{ borderColor: convertir === o.valor ? '#B45309' : '#E6DED6', background: convertir === o.valor ? '#FFF1E5' : 'white' }}>
                  <span className="block text-sm font-semibold" style={{ color: '#20242A' }}>{convertir === o.valor ? '● ' : '○ '}{o.titulo}</span>
                  <span className="block text-xs mt-0.5" style={{ color: '#59636F' }}>{o.texto}</span>
                </button>
              ))}
            </div>
          </div>
        )}
        {nueva && convertir && (
          <FormField label="Tienda que se convierte en ruta">
            {libres.length > 0 ? (
              <Selector value={form.sucursalId} onChange={cambiar('sucursalId')} etiqueta="Tienda que se convierte en ruta"
                opciones={libres.map(s => ({ valor: s.id, texto: s.nombre }))} />
            ) : (
              <p className="text-sm" style={{ color: '#B42318' }}>No hay tiendas sin computadoras de caja. Elige «Ruta nueva».</p>
            )}
            <p className="text-xs mt-1" style={{ color: '#59636F' }}>Las tiendas con computadoras de caja no aparecen aquí: una ruta no lleva cajas.</p>
          </FormField>
        )}
        {!(nueva && convertir) && (
          <FormField label="Nombre de la ruta" required={!form.sucursalId}>
            <input className="input-field" placeholder="Ruta Norte" value={form.nombre} onChange={e => cambiar('nombre')(e.target.value)} />
            <p className="text-xs mt-1" style={{ color: '#59636F' }}>Así la verán los choferes y en los reportes.</p>
          </FormField>
        )}
        <FormField label="Prefijo de folios" required>
          <input className="input-field" placeholder="RNORTE" maxLength={10} autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={form.prefijo} onChange={e => cambiar('prefijo')(e.target.value.toUpperCase().replace(/\s/g, ''))} />
          <p className="text-xs mt-1" style={{ color: '#59636F' }}>Unas letras cortas al inicio de cada ticket del camión, para saber de qué ruta es. Ej. {form.prefijo.trim() || 'RNORTE'}-3F25-000001</p>
        </FormField>
        <FormField label="Vehículo que sale normalmente">
          <Selector value={form.vehiculoId} onChange={cambiar('vehiculoId')} etiqueta="Vehículo habitual"
            opciones={[{ valor: '', texto: 'Ninguno fijo' }, ...vehiculos.filter(v => v.activo || v.id === form.vehiculoId).map(v => ({ valor: v.id, texto: nombreVehiculo(v) }))]} />
          <p className="text-xs mt-1" style={{ color: '#59636F' }}>En cada jornada el chofer confirma qué vehículo salió: si se descompone, sale otro.</p>
        </FormField>
        {!nueva && <Interruptor activo={form.activo} onChange={cambiar('activo')}>Activa</Interruptor>}
        {error && <p className="text-sm font-semibold" role="alert" style={{ color: '#B42318' }}>{error}</p>}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Guardando…' : 'Guardar'} />
    </Modal>
  )
}

/* ── Rutas: alta, prefijo de folios, vehículo habitual y teléfonos ligados ──── */
/* Teléfonos de una ruta con su botón de baja (en la tabla y, en el celular, debajo del nombre:
   dar de baja un teléfono perdido tiene que poderse desde cualquier lado). */
function TelefonosRuta({ ruta, onCambiar }) {
  if (ruta.telefonos.length === 0) return <span className="text-sm" style={{ color: '#59636F' }}>Ningún teléfono ligado</span>
  return ruta.telefonos.map(t => (
    <p key={t.id} className="text-xs flex items-center flex-wrap gap-x-1.5" style={{ color: '#59636F', opacity: t.activo ? 1 : 0.7 }}>
      <span>
        Terminal <strong style={{ color: '#20242A' }}>{t.terminal}</strong>{t.nombre ? ` · ${t.nombre}` : ''} · {t.cuenta?.usuario ?? '—'} · {!t.activo ? 'dado de baja' : t.ultimo_contacto ? `subió ${haceCuanto(new Date(t.ultimo_contacto).getTime())}` : 'sin subir nada'}
      </span>
      <button type="button" onClick={() => onCambiar(t, !t.activo)} className="underline py-1"
        style={{ color: t.activo ? '#B42318' : '#B45309' }}
        aria-label={`${t.activo ? 'Dar de baja' : 'Reactivar'} la terminal ${t.terminal} de ${ruta.nombre}`}>
        {t.activo ? 'Dar de baja' : 'Reactivar'}
      </button>
    </p>
  ))
}

function ListaRutas({ consulta, vehiculos, onIrA }) {
  const { datos, cargando, error, recargar } = consulta
  const [editando, setEditando] = useState(undefined) // undefined: cerrado · null: nueva · ruta: editar
  const rutas = datos ?? []
  const vistas = usePaginas(rutas)
  useEscapeKey(() => setEditando(undefined))

  // Sin "¿Seguro?": se hace al momento y el aviso trae "Deshacer" unos segundos (dar de baja un
  // teléfono perdido tiene que ser rápido, y equivocarse se arregla con un toque).
  const cambiarAcceso = async (t, activo, conDeshacer = true) => {
    try {
      await cambiarTelefono(t.id, activo)
      recargar()
      const deshacer = conDeshacer ? { label: 'Deshacer', fn: () => cambiarAcceso(t, !activo, false) } : undefined
      if (activo) toast.success('Teléfono reactivado', `Terminal ${t.terminal}: ya puede subir lo pendiente`, deshacer)
      else toast.warning('Teléfono dado de baja', `Terminal ${t.terminal}: ya no puede subir nada`, deshacer)
    } catch (e) {
      toast.error('No se pudo cambiar el teléfono', e.message)
    }
  }

  return (
    <div className="space-y-5">
      <AvisoError error={error} onReintentar={recargar} />
      {cargando ? <SkeletonTableRows rows={3} /> : (
        <div className="card overflow-hidden">
          <div className="section-head">
            <div className="flex items-center gap-2 flex-wrap">
              <Route className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Rutas</strong></span>
              {datos !== undefined && <span style={{ fontSize: '.75rem', color: '#59636F' }}>{plural(rutas.length, 'ruta')}</span>}
            </div>
            <button className="btn-primary" onClick={() => setEditando(null)} disabled={datos === undefined}><Plus className="w-4 h-4" /> Agregar ruta</button>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de rutas">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Ruta</th>
                  <th>Folios</th>
                  <th className="hidden md:table-cell">Teléfonos</th>
                  <th>Estado</th>
                  <th>Editar</th>
                </tr>
              </thead>
              <tbody>
                {vistas.visibles.map(ru => (
                  <tr key={ru.sucursal_id}>
                    <td>
                      <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{ru.nombre}</p>
                      <p className="text-xs" style={{ color: '#59636F' }}>{ru.vehiculo ? `Sale normalmente ${nombreVehiculo(ru.vehiculo)}` : 'Sin vehículo fijo'}</p>
                      <div className="md:hidden mt-1.5"><TelefonosRuta ruta={ru} onCambiar={cambiarAcceso} /></div>
                    </td>
                    <td><span className="text-sm font-semibold" style={{ color: '#20242A', fontFamily: 'ui-monospace, monospace' }}>{ru.prefijo}</span></td>
                    <td className="hidden md:table-cell">
                      <TelefonosRuta ruta={ru} onCambiar={cambiarAcceso} />
                    </td>
                    <td><Estado label={ru.activo ? 'Activa' : 'Inactiva'} color="gray" normal={ru.activo} /></td>
                    <td>
                      <button onClick={() => setEditando(ru)} className="action-btn" title="Editar ruta" aria-label={`Editar ${ru.nombre}`}><Edit className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination {...vistas.pieza} />
          {datos !== undefined && rutas.length === 0 && (
            vehiculos.length === 0 ? (
              <EmptyState icon={Truck} title="Primero da de alta un vehículo" subtitle="Cada ruta sale con un camión. Después regresa aquí para crear la ruta.">
                <button type="button" className="btn-primary mt-3" onClick={() => onIrA('vehiculos')}>Ir a Vehículos <ArrowRight className="w-4 h-4" /></button>
              </EmptyState>
            ) : (
              <EmptyState icon={Route} title="Aún no tienes rutas" subtitle="Crea la primera: su nombre, un prefijo para los folios (RNORTE) y el camión con el que sale normalmente.">
                <button type="button" className="btn-primary mt-3" onClick={() => setEditando(null)}><Plus className="w-4 h-4" /> Agregar la primera ruta</button>
              </EmptyState>
            )
          )}
        </div>
      )}

      {editando !== undefined && (
        <FormRuta ruta={editando} rutas={rutas} vehiculos={vehiculos} onClose={() => setEditando(undefined)} onGuardado={() => { setEditando(undefined); recargar() }} />
      )}
    </div>
  )
}

/* ── Alta o cambio de un vehículo ──── */
function FormVehiculo({ vehiculo, onClose, onGuardado }) {
  const nuevo = !vehiculo
  const [form, setForm] = useState(() => ({
    id: vehiculo?.id ?? null,
    numeroEconomico: vehiculo?.numero_economico ?? '',
    placas: vehiculo?.placas ?? '',
    marca: vehiculo?.marca ?? '',
    modelo: vehiculo?.modelo ?? '',
    anio: vehiculo?.anio ?? '',
    kilometraje: vehiculo?.kilometraje ?? '',
    notas: vehiculo?.notas ?? '',
    activo: vehiculo?.activo ?? true,
  }))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cambiar = (campo) => (valor) => { setForm(f => ({ ...f, [campo]: valor })); setError('') }

  const guardar = async () => {
    if (!form.numeroEconomico.trim()) return setError('Escribe el número económico')
    if (!form.placas.trim()) return setError('Escribe las placas')
    if (form.anio !== '' && !/^\d{4}$/.test(String(form.anio))) return setError('El año son 4 números')
    if (form.kilometraje !== '' && !/^\d+$/.test(String(form.kilometraje))) return setError('El kilometraje es un número entero')
    setGuardando(true)
    try {
      // Sin cambio en el kilometraje se manda vacío: así no pisa el que subió un chequeo mientras tanto
      const datos = { ...form, kilometraje: vehiculo && String(form.kilometraje) === String(vehiculo.kilometraje) ? null : form.kilometraje }
      await guardarVehiculo(datos)
      toast.success(nuevo ? 'Vehículo agregado' : 'Vehículo actualizado', form.numeroEconomico.trim())
      onGuardado()
    } catch (e) {
      setError(e.message)
      setGuardando(false)
    }
  }

  return (
    <Modal title={nuevo ? 'Agregar vehículo' : `Editar ${vehiculo.numero_economico}`} onClose={onClose}>
      <div className="p-6 space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <FormField label="Número económico" required>
            <input className="input-field" placeholder="Eco 12" autoCorrect="off" spellCheck={false} value={form.numeroEconomico} onChange={e => cambiar('numeroEconomico')(e.target.value)} />
          </FormField>
          <FormField label="Placas" required>
            <input className="input-field" placeholder="JAL-123-B" autoCapitalize="characters" autoCorrect="off" spellCheck={false} value={form.placas} onChange={e => cambiar('placas')(e.target.value.toUpperCase())} />
          </FormField>
          <FormField label="Marca">
            <input className="input-field" placeholder="Isuzu" value={form.marca} onChange={e => cambiar('marca')(e.target.value)} />
          </FormField>
          <FormField label="Modelo">
            <input className="input-field" placeholder="ELF 400" autoCorrect="off" spellCheck={false} value={form.modelo} onChange={e => cambiar('modelo')(e.target.value)} />
          </FormField>
          <FormField label="Año">
            <input className="input-field" inputMode="numeric" maxLength={4} placeholder="2021" value={form.anio} onChange={e => cambiar('anio')(e.target.value.replace(/\D/g, ''))} />
          </FormField>
          <FormField label="Kilometraje">
            <input className="input-field" inputMode="numeric" placeholder="85000" value={form.kilometraje} onChange={e => cambiar('kilometraje')(e.target.value.replace(/\D/g, ''))} />
          </FormField>
        </div>
        <p className="text-xs" style={{ color: '#59636F' }}>El kilometraje se actualiza solo con cada chequeo y cierre; aquí solo se corrige.</p>
        <FormField label="Notas">
          <input className="input-field" placeholder="Póliza, próximo servicio…" value={form.notas} onChange={e => cambiar('notas')(e.target.value)} />
        </FormField>
        {!nuevo && <Interruptor activo={form.activo} onChange={cambiar('activo')}>Activo</Interruptor>}
        {error && <p className="text-sm font-semibold" role="alert" style={{ color: '#B42318' }}>{error}</p>}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Guardando…' : 'Guardar'} />
    </Modal>
  )
}

/* ── Vehículos: placas, kilometraje y último chequeo ──── */
function Vehiculos({ consulta }) {
  const { datos, cargando, error, recargar } = consulta
  const [editando, setEditando] = useState(undefined)
  const vehiculos = datos ?? []
  const vistas = usePaginas(vehiculos)
  useEscapeKey(() => setEditando(undefined))

  return (
    <div className="space-y-5">
      <AvisoError error={error} onReintentar={recargar} />
      {cargando ? <SkeletonTableRows rows={3} /> : (
        <div className="card overflow-hidden">
          <div className="section-head">
            <div className="flex items-center gap-2 flex-wrap">
              <Truck className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
              <span className="section-head-text"><strong>Vehículos</strong></span>
              {datos !== undefined && <span style={{ fontSize: '.75rem', color: '#59636F' }}>{plural(vehiculos.length, 'vehículo')}</span>}
            </div>
            <button className="btn-primary" onClick={() => setEditando(null)} disabled={datos === undefined}><Plus className="w-4 h-4" /> Agregar vehículo</button>
          </div>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de vehículos">
            <table className="table-modern">
              <thead>
                <tr>
                  <th>Vehículo</th>
                  <th>Kilometraje</th>
                  <th className="hidden md:table-cell">Último chequeo</th>
                  <th>Estado</th>
                  <th>Editar</th>
                </tr>
              </thead>
              <tbody>
                {vistas.visibles.map(v => {
                  const chq = v.ultimo_chequeo ? estadoChequeo({ chequeo_resultado: v.ultimo_chequeo.resultado }) : null
                  return (
                    <tr key={v.id}>
                      <td>
                        <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{nombreVehiculo(v)}</p>
                        <p className="text-xs" style={{ color: '#59636F' }}>{[v.marca, v.modelo, v.anio].filter(Boolean).join(' ') || '—'}</p>
                      </td>
                      <td>
                        <p className="text-sm" style={{ color: '#20242A', fontVariantNumeric: 'tabular-nums' }}>{kilometros(v.kilometraje)}</p>
                        {v.kilometraje_en && <p className="text-xs" style={{ color: '#59636F' }}>{diaCorto(v.kilometraje_en)}</p>}
                      </td>
                      <td className="hidden md:table-cell">
                        {chq ? (
                          <span className="flex items-center gap-2">
                            <Estado label={chq.label} color={chq.color} normal={chq.normal} />
                            <span className="text-xs" style={{ color: '#59636F' }}>{diaCorto(v.ultimo_chequeo.fecha)}</span>
                          </span>
                        ) : <span className="text-sm" style={{ color: '#59636F' }}>Nunca</span>}
                      </td>
                      <td><Estado label={v.activo ? 'Activo' : 'Inactivo'} color="gray" normal={v.activo} /></td>
                      <td>
                        <button onClick={() => setEditando(v)} className="action-btn" title="Editar vehículo" aria-label={`Editar ${v.numero_economico}`}><Edit className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
          <Pagination {...vistas.pieza} />
          {datos !== undefined && vehiculos.length === 0 && (
            <EmptyState icon={Truck} title="Aún no tienes vehículos" subtitle="Da de alta cada camión con su número económico, placas y kilometraje. Luego crea las rutas.">
              <button type="button" className="btn-primary mt-3" onClick={() => setEditando(null)}><Plus className="w-4 h-4" /> Agregar el primer vehículo</button>
            </EmptyState>
          )}
        </div>
      )}

      {editando !== undefined && (
        <FormVehiculo vehiculo={editando} onClose={() => setEditando(undefined)} onGuardado={() => { setEditando(undefined); recargar() }} />
      )}
    </div>
  )
}

/* ── Alta o cambio de un punto del chequeo ──── */
function FormPunto({ punto, onClose, onGuardado }) {
  const nuevo = !punto
  const [form, setForm] = useState(() => ({
    id: punto?.id ?? null, nombre: punto?.nombre ?? '', descripcion: punto?.descripcion ?? '',
    critico: punto?.critico ?? false, orden: punto?.orden ?? null, activo: punto?.activo ?? true,
  }))
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const cambiar = (campo) => (valor) => { setForm(f => ({ ...f, [campo]: valor })); setError('') }

  const guardar = async () => {
    if (!form.nombre.trim()) return setError('Escribe el nombre del punto')
    setGuardando(true)
    try {
      await guardarPuntoChequeo(form)
      toast.success(nuevo ? 'Punto agregado' : 'Punto actualizado', form.nombre.trim())
      onGuardado()
    } catch (e) {
      setError(e.message)
      setGuardando(false)
    }
  }

  return (
    <Modal title={nuevo ? 'Agregar punto' : `Editar ${punto.nombre}`} onClose={onClose}>
      <div className="p-6 space-y-4">
        <FormField label="Qué se revisa" required>
          <input className="input-field" placeholder="Llantas" value={form.nombre} onChange={e => cambiar('nombre')(e.target.value)} />
        </FormField>
        <FormField label="Cómo se revisa">
          <input className="input-field" placeholder="Presión, desgaste y llanta de refacción" value={form.descripcion} onChange={e => cambiar('descripcion')(e.target.value)} />
        </FormField>
        <Interruptor activo={form.critico} onChange={cambiar('critico')}>Crítico: si falla, la jornada se marca en rojo</Interruptor>
        {!nuevo && <Interruptor activo={form.activo} onChange={cambiar('activo')}>Se revisa (activo)</Interruptor>}
        {error && <p className="text-sm font-semibold" role="alert" style={{ color: '#B42318' }}>{error}</p>}
      </div>
      <ModalFooter onCancel={onClose} onConfirm={guardar} disabled={guardando} confirmLabel={guardando ? 'Guardando…' : 'Guardar'} />
    </Modal>
  )
}

/* ── Chequeo: qué revisa el chofer al salir y si una falla crítica impide salir ──── */
function Chequeo() {
  const { datos, cargando, error, recargar } = useConsulta(listarPuntosChequeo)
  const [editando, setEditando] = useState(undefined)
  const [cambiando, setCambiando] = useState(false)
  const puntos = datos?.puntos ?? []
  useEscapeKey(() => setEditando(undefined))

  const cambiarBloqueo = async (bloquea) => {
    setCambiando(true)
    try {
      await configurarChequeo(bloquea)
      toast.success(bloquea ? 'Una falla crítica ya no deja salir' : 'Una falla crítica ya no impide salir', 'Los teléfonos lo toman al empezar el día')
      recargar()
    } catch (e) {
      toast.error('No se pudo cambiar', e.message)
    } finally {
      setCambiando(false)
    }
  }

  return (
    <div className="space-y-5">
      <AvisoError error={error} onReintentar={recargar} />
      {cargando ? <SkeletonTableRows rows={4} /> : datos && (
        <>
          <div className="card p-5 space-y-2">
            <Interruptor activo={datos.bloqueaSalida} onChange={cambiando ? () => {} : cambiarBloqueo}>
              No dejar salir si falla un punto crítico
            </Interruptor>
            <p className="text-xs" style={{ color: '#59636F' }}>
              El chofer hace el chequeo en el teléfono antes de salir: cada punto bien o mal, con comentario y foto opcional. Si esto está apagado puede salir igual, y la jornada aparece en rojo aquí.
            </p>
          </div>

          <div className="card overflow-hidden">
            <div className="section-head">
              <div className="flex items-center gap-2 flex-wrap">
                <ClipboardCheck className="w-4 h-4 flex-shrink-0" style={{ color: '#59636F' }} aria-hidden="true" />
                <span className="section-head-text"><strong>Puntos del chequeo</strong></span>
                <span style={{ fontSize: '.75rem', color: '#59636F' }}>{plural(puntos.filter(p => p.activo).length, 'punto')} activo{puntos.filter(p => p.activo).length === 1 ? '' : 's'}</span>
              </div>
              <button className="btn-primary" onClick={() => setEditando(null)}><Plus className="w-4 h-4" /> Agregar punto</button>
            </div>
            <ul>
              {puntos.map(p => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-5 py-3" style={{ borderTop: '1px solid #E6DED6', opacity: p.activo ? 1 : 0.55 }}>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="text-sm font-semibold" style={{ color: '#20242A' }}>{p.nombre}</span>
                      {p.critico && <Badge label="Crítico" color="red" />}
                      {!p.activo && <Badge label="No se revisa" color="gray" />}
                    </span>
                    {p.descripcion && <span className="block text-xs" style={{ color: '#59636F' }}>{p.descripcion}</span>}
                  </span>
                  <button onClick={() => setEditando(p)} className="action-btn flex-shrink-0" title="Editar punto" aria-label={`Editar ${p.nombre}`}><Edit className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}

      {editando !== undefined && (
        <FormPunto punto={editando} onClose={() => setEditando(undefined)} onGuardado={() => { setEditando(undefined); recargar() }} />
      )}
    </div>
  )
}

/* ── Pedidos a sucursales: el almacén los prepara, un camión los lleva y la sucursal los recibe ── */
// Lo que va distinto de lo autorizado y, si el chofer espera respuesta, los dos botones para contestarle
function CargaDelPedido({ pedido: p, alCambiar }) {
  const [nota, setNota] = useState('')
  const [guardando, setGuardando] = useState(false)
  const espera = esperaPermiso(p)
  const distinto = p.carga?.diferencias ?? []
  async function contestar(si) {
    setGuardando(true)
    try {
      await decidirCarga(p.carga.id, si, nota.trim())
      toast.success(si ? 'Listo: el chofer ya puede salir.' : 'Listo: el chofer la cuenta otra vez.')
      alCambiar()
    } catch (e) {
      // Se trae cómo quedó: con los botones a la vista se volvía a intentar
      toast.error(/ya cambió/.test(e.message) ? 'Alguien ya contestó, o el chofer la contó otra vez. Aquí está cómo quedó.' : e.message)
      alCambiar()
    } finally { setGuardando(false) }
  }
  if (p.recibido_en || (!distinto.length && !p.fallo)) return null
  const cuanto = (n, unidad) => (unidad === 'KG' ? `${Number(n)} kg` : `${Number(n)} pz`)
  return (
    <div className="mt-2 space-y-2">
      {p.fallo && <p className="text-sm font-semibold" style={{ color: '#B42318' }}>{p.fallo.motivo}. La mercancía la trae el chofer; cuando regrese, regístralo en la caja: Rutas → Entregas → «Ya regresó».</p>}
      {distinto.length > 0 && (
        <ul className="text-sm space-y-1" style={{ color: '#20242A' }}>
          {distinto.map(d => (
            <li key={d.detalle_id}><b>{d.nombre}</b>: lleva {cuanto(d.cargada, d.unidad)} de {cuanto(d.pedida, d.unidad)}{d.motivo ? ` · ${d.motivo}` : ''}{d.caducado ? ' · Ya caducó' : ''}</li>
          ))}
        </ul>
      )}
      {espera && (
        <>
          <input className="input-field" value={nota} onChange={e => setNota(e.target.value)} maxLength={200} placeholder="Dile algo al chofer (opcional)" aria-label="Dile algo al chofer" />
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary" disabled={guardando} onClick={() => contestar(true)}>Que salga así</button>
            <button type="button" className="btn-secondary" disabled={guardando} onClick={() => contestar(false)}>Que la cuente otra vez</button>
          </div>
        </>
      )}
    </div>
  )
}

function PedidosSucursales() {
  const { datos, cargando, error, recargar } = useConsulta(() => listarPedidosSucursales(7), [], { enVivo: ['ruta_envios'] })
  // Primero el que tiene a un chofer esperando
  const pedidos = [...(datos ?? [])].sort((a, b) => esperaPermiso(b) - esperaPermiso(a))
  // Con muchas tiendas son cientos en una semana: se busca la que interesa
  const [busca, setBusca] = useState('')
  const q = sinAcentos(busca.trim())
  const encontrados = q ? pedidos.filter(p => [p.sucursal, p.ruta, p.folio].some(x => contiene(x, q))) : pedidos
  const vistos = usePorPartes(encontrados, 12)
  const cuenta = (f) => pedidos.filter(f).length
  return (
    <div className="space-y-4">
      <p className="text-sm" style={{ color: '#59636F' }}>
        Surtidos de los últimos 7 días a sucursales y a camiones. El chofer cuenta lo que lleva para las tiendas y para vender: si no va completo, espera tu permiso para salir. El de una sucursal pasa a «Recibido» cuando la sucursal lo confirma en su caja.
      </p>
      <KpiBar items={[
        { label: 'En el almacén', value: cuenta(p => !p.ruta && !p.recibido_en) },
        { label: 'En camino', value: cuenta(p => p.ruta && !p.recibido_en) },
        { label: 'Recibidos', value: cuenta(p => p.recibido_en), good: true },
        { label: 'Con diferencias', value: cuenta(p => p.con_diferencia), alert: cuenta(p => p.con_diferencia) > 0 },
      ]} />
      <AvisoError error={error} onReintentar={recargar} />
      {cargando && !datos ? <SkeletonTableRows rows={4} /> : pedidos.length === 0 ? (
        <EmptyState icon={PackageCheck} title="No hay pedidos" subtitle="Cuando el almacén surta una sucursal o un camión desde la caja, aparecerá aquí." />
      ) : (
        <>
        {pedidos.length > 12 && <SearchInput value={busca} onChange={setBusca} placeholder="Buscar sucursal, ruta o folio…" resultCount={q ? encontrados.length : undefined} />}
        {encontrados.length === 0 && <EmptyState icon={PackageCheck} title="Sin resultados" subtitle="Ningún pedido coincide con la búsqueda." />}
        <ul className="space-y-2">
          {vistos.visibles.map(p => {
            const est = estadoPedido(p)
            return (
              <li key={p.id} className="card p-4 flex flex-wrap items-start gap-3">
                <span className="w-10 h-10 rounded-xl grid place-items-center flex-shrink-0" style={{ background: '#FFF1E5', color: '#9C4708' }} aria-hidden="true"><Store className="w-5 h-5" /></span>
                <div className="flex-1 min-w-[12rem]">
                  <p className="font-bold" style={{ color: '#20242A' }}>{p.para_vender ? `Para vender · ${p.ruta}` : p.sucursal}</p>
                  <p className="text-sm" style={{ color: '#59636F' }}>{p.para_vender ? 'Carga' : 'Pedido'} {p.folio} · {plural(p.productos, 'producto')} · {fechaHora(p.fecha)}</p>
                  {p.notas && <p className="text-sm font-semibold" style={{ color: '#8A5100' }}>{p.notas}</p>}
                  <p className="text-xs mt-1" style={{ color: '#59636F' }}>
                    {[p.tomado_en && `Lo tomó ${p.ruta} a las ${hora(p.tomado_en)}`, p.recibido_en && `${p.para_vender ? 'Contada' : 'Recibido'} a las ${hora(p.recibido_en)}`].filter(Boolean).join(' · ')}
                  </p>
                  <CargaDelPedido pedido={p} alCambiar={recargar} />
                </div>
                <Badge label={est.texto} color={est.color} />
              </li>
            )
          })}
          {vistos.pieza.faltan > 0 && <li><VerMas {...vistos.pieza} /></li>}
        </ul>
        </>
      )}
    </div>
  )
}

export default function Rutas() {
  const [vista, setVista] = useEstadoSesion('rutas:vista', 'jornadas')
  const { ver, key } = useVer()
  useEffect(() => { if (ver) setVista(ver === 'pedidos' ? 'pedidos' : 'jornadas') }, [ver, key]) // eslint-disable-line react-hooks/exhaustive-deps
  const rutas = useConsulta(listarRutas, [], { enVivo: ['ruta_envios'] })
  const vehiculos = useConsulta(listarVehiculos, [], { enVivo: ['ruta_envios'] })

  return (
    <div className="space-y-6">
      <PageHeader title="Rutas y camiones" estado={<span id="estado-rutas" className="flex" />}>
        <Segmentado
          opciones={[
            { valor: 'jornadas', texto: 'Jornadas', icono: Receipt },
            { valor: 'pedidos', texto: 'Entregas', icono: Store },
            { valor: 'rutas', texto: 'Rutas', icono: Route, cuenta: rutas.datos?.length },
            { valor: 'vehiculos', texto: 'Vehículos', icono: Truck, cuenta: vehiculos.datos?.length },
            { valor: 'chequeo', texto: 'Chequeo', icono: ClipboardCheck },
            { valor: 'gasolina', texto: 'Gasolina', icono: Fuel },
          ]}
          value={vista}
          onChange={setVista}
          etiqueta="Vista"
        />
      </PageHeader>
      {vista === 'rutas' ? <ListaRutas consulta={rutas} vehiculos={vehiculos.datos ?? []} onIrA={setVista} />
        : vista === 'vehiculos' ? <Vehiculos consulta={vehiculos} />
        : vista === 'chequeo' ? <Chequeo />
        : vista === 'pedidos' ? <PedidosSucursales />
        : vista === 'gasolina' ? <Gasolina />
        : <Jornadas rutas={rutas.datos ?? []} cargandoRutas={rutas.cargando || rutas.datos === undefined} />}
    </div>
  )
}
