import { useEffect, useMemo, useState } from 'react'
import { ShoppingBag, Search, Banknote, ReceiptText, Truck, ChevronRight } from 'lucide-react'
import PageHeader from '../components/PageHeader'
import KpiBar from '../components/KpiBar'
import EnVivo from '../components/EnVivo'
import FiltroPeriodo from '../components/FiltroPeriodo'
import SearchInput from '../components/SearchInput'
import AvisoError from '../components/AvisoError'
import EmptyState from '../components/EmptyState'
import FilaDesglose from '../components/FilaDesglose'
import TituloTarjeta from '../components/TituloTarjeta'
import Pagination from '../components/Pagination'
import Modal from '../components/Modal'
import { SkeletonLine, SkeletonTableRows } from '../components/Skeleton'
import { useConsulta } from '../hooks/useConsulta'
import { useDebounce } from '../hooks/useDebounce'
import { usePorPartes } from '../hooks/usePorPartes'
import VerMas from '../components/VerMas'
import { usePeriodo } from '../hooks/usePeriodo'
import { useEstadoSesion } from '../hooks/useEstadoSesion'
import { listarCompras, listarRenglonesCompra } from '../api/compras'
import { resumenCompras, hojaValida } from '../lib/calculos'
import { pesos, plural, cantidad, fecha, fechaHora, sinAcentos, contiene } from '../utils/fmt'

const PER_PAGE = 10
const proveedorDe = (compra) => compra.proveedores?.nombre ?? 'Sin proveedor'

/* ── Una nota de compra: sus productos se piden al abrirla ─── */
function DetalleCompra({ compra, onClose }) {
  const { datos: renglones, cargando, error, recargar } = useConsulta(() => listarRenglonesCompra(compra.id), [compra.id])
  return (
    <Modal title={proveedorDe(compra)} subtitle={`${compra.folio} · ${fechaHora(compra.fecha)}`} onClose={onClose} maxWidth="lg">
      <div className="px-6 py-4">
        {(compra.documento || compra.notas) && (
          <p className="text-sm mb-3" style={{ color: '#59636F' }}>
            {[compra.documento && `Nota del proveedor: ${compra.documento}`, compra.notas].filter(Boolean).join(' · ')}
          </p>
        )}
        {cargando && <div className="space-y-3"><SkeletonLine h="h-3" /><SkeletonLine w="w-2/3" h="h-3" /><SkeletonLine h="h-3" /></div>}
        <AvisoError error={error} onReintentar={recargar} />
        <ul className="space-y-3">
          {(renglones ?? []).map(r => {
            // Si se compró por caja u otra presentación, la cantidad es de esa presentación
            const cuanto = (n) => r.presentaciones?.nombre ? `${Number(n).toLocaleString('es-MX')} ${r.presentaciones.nombre}` : cantidad(n, r.productos?.unidad)
            return (
              <li key={r.id} className="flex justify-between items-start gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold" style={{ color: '#20242A' }}>{r.productos?.nombre ?? 'Producto'}</p>
                  <p className="text-xs" style={{ color: '#59636F' }}>
                    {cuanto(r.cantidad_pagada)} × {pesos(r.costo_unitario_centavos)}
                    {Number(r.cantidad_bonificada) > 0 && <strong style={{ color: '#146C34' }}> · de regalo {cuanto(r.cantidad_bonificada)}</strong>}
                  </p>
                </div>
                <span className="text-sm font-semibold flex-shrink-0" style={{ color: '#20242A' }}>{pesos(r.importe_centavos)}</span>
              </li>
            )
          })}
        </ul>
        <div className="mt-4 pt-4 flex items-center justify-between" style={{ borderTop: '1px solid #E6DED6' }}>
          <span className="text-sm" style={{ color: '#59636F' }}>Total de la compra</span>
          <span className="text-lg font-bold" style={{ color: '#20242A' }}>{pesos(compra.total_centavos)}</span>
        </div>
      </div>
    </Modal>
  )
}

export default function Compras() {
  const [search, setSearch] = useEstadoSesion('compras:buscar', '')
  const buscado = useDebounce(search)
  const periodo = usePeriodo('mes', 'compras')
  const { desde, hasta } = periodo
  const [hoja, setPage] = useState(1)
  const [abierta, setAbierta] = useState(null)

  const { datos, cargando, error, actualizando, recargar } = useConsulta(() => listarCompras({ desde, hasta }), [desde, hasta])
  const compras = useMemo(() => datos?.filas ?? [], [datos])
  const resumen = useMemo(() => resumenCompras(compras), [compras])
  const proveedoresVistos = usePorPartes(resumen.proveedores)
  const visibles = useMemo(() => {
    const q = sinAcentos(buscado.trim())
    return compras.filter(c => !q || [c.folio, c.documento, proveedorDe(c)].some(x => contiene(x ?? '', q)))
  }, [compras, buscado])
  const page = hojaValida(hoja, visibles.length, PER_PAGE)
  const pagina = visibles.slice((page - 1) * PER_PAGE, page * PER_PAGE)
  useEffect(() => { setPage(1) }, [buscado, desde, hasta])

  // Mientras llega la primera respuesta, o si falló, no hay cifras que mostrar: un cero se leería como dato real.
  const sinDatos = datos === undefined
  const mayor = resumen.proveedores[0]

  return (
    <div className="space-y-6">
      <PageHeader title="Compras" subtitle="Lo que se le compró a cada proveedor. Se captura en la caja del almacén."
        estado={<EnVivo actualizando={actualizando} error={error} />} />

      <div className="barra-filtros"><FiltroPeriodo periodo={periodo} /></div>

      <KpiBar estado={cargando ? 'cargando' : sinDatos ? 'error' : null} items={[
        { icon: Banknote, label: 'Comprado', value: pesos(resumen.total), sub: 'en el periodo' },
        { icon: ReceiptText, label: 'Compras', value: resumen.compras, sub: resumen.compras ? `promedio ${pesos(Math.round(resumen.total / resumen.compras))}` : 'ninguna en el periodo' },
        { icon: Truck, label: 'Proveedores', value: resumen.proveedores.length, sub: mayor ? `más a ${mayor.nombre}` : ' ' },
      ]} />

      <AvisoError error={error} onReintentar={recargar} />
      {datos?.truncado && <p className="text-sm font-semibold" style={{ color: '#8A5100' }}>Son demasiadas compras y solo se sumaron las más recientes. Elige un periodo más corto.</p>}

      {resumen.proveedores.length > 1 && (
        <div className="card p-5">
          <TituloTarjeta icon={Truck} titulo="A quién se le compró" />
          <div className="flex flex-col gap-3">
            {proveedoresVistos.visibles.map(p => {
              const pct = resumen.total ? Math.round(p.centavos / resumen.total * 100) : 0
              return <FilaDesglose key={p.id} etiqueta={p.nombre} cuenta={plural(p.compras, 'compra')} derecha={`${pesos(p.centavos)} · ${pct}%`} pct={pct} color="#B45309" />
            })}
            <VerMas {...proveedoresVistos.pieza} />
          </div>
        </div>
      )}

      {cargando ? <SkeletonTableRows /> : (
        <div className="card overflow-hidden">
          <div className="data-toolbar">
            <SearchInput value={search} onChange={setSearch} placeholder="Buscar proveedor, folio o nota…" resultCount={visibles.length} />
          </div>
          <ul className="lista-movil">
            {pagina.map(c => (
              <li key={c.id}>
                <button type="button" className="lista-movil-fila" onClick={() => setAbierta(c)}>
                  <span className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold min-w-0 wrap-break-word" style={{ color: '#20242A' }}>{proveedorDe(c)}</span>
                    <span className="text-base font-bold flex-shrink-0" style={{ color: '#20242A' }}>{pesos(c.total_centavos)}</span>
                  </span>
                  <span className="flex items-center justify-between gap-3 mt-2">
                    <span className="text-xs truncate" style={{ color: '#59636F' }}>
                      {fecha(c.fecha)} · {plural(c.compra_detalle?.length ?? 0, 'producto')} · {c.documento ?? c.folio}
                    </span>
                    <ChevronRight className="w-4 h-4 flex-shrink-0" style={{ color: '#6B7480' }} aria-hidden="true" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {visibles.length === 0 && (
            <EmptyState icon={compras.length ? Search : ShoppingBag}
              title={sinDatos ? 'No se pudieron cargar las compras' : compras.length ? 'Sin resultados' : 'Sin compras en este periodo'}
              subtitle={!sinDatos && !compras.length ? 'Aparecen aquí cuando se registran en la caja del almacén.' : undefined} />
          )}
          <Pagination total={visibles.length} page={page} perPage={PER_PAGE} onChange={setPage} />
        </div>
      )}

      {abierta && <DetalleCompra key={abierta.id} compra={abierta} onClose={() => setAbierta(null)} />}
    </div>
  )
}
