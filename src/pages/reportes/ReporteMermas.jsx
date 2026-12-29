import { useState, useEffect, useMemo } from 'react'
import { Trash2, Banknote, Package, Tags } from 'lucide-react'
import { SkeletonReport } from '../../components/Skeleton'
import FilaDesglose from '../../components/FilaDesglose'
import Pagination from '../../components/Pagination'
import ChartCard from '../../components/ChartCard'
import TableCard from '../../components/TableCard'
import AvisoError from '../../components/AvisoError'
import { descargarExcel } from '../../utils/excel'
import { notaIncompleto } from '../../lib/calculos'
import { useConsulta } from '../../hooks/useConsulta'
import { useImprimiendo } from '../../hooks/useImprimiendo'
import { listarMermas } from '../../api/inventario'
import { pesos, cantidad, fecha, plural } from '../../utils/fmt'
import { motivoDeMerma } from '../../utils/mermas'
import { PAGE_SIZE, celdaTotal } from './constantes'
import { Kpis, SinDatos } from './piezas'

/* ── MERMAS ──────────────────────────────────────────────── */
export default function ReporteMermas({ filtro, nombreCorto }) {
  const [page, setPage] = useState(1)
  const imprimiendo = useImprimiendo()
  const q = useConsulta(
    () => listarMermas(filtro),
    [filtro.desde, filtro.hasta, filtro.sucursalId],
  )
  const mermas = q.datos?.filas
  const r = useMemo(() => {
    const filas = mermas ?? []
    const porMotivo = new Map()
    for (const m of filas) {
      const motivo = motivoDeMerma(m.motivo)
      const g = porMotivo.get(motivo) ?? { motivo, centavos: 0, casos: 0 }
      g.centavos += m.costo_centavos ?? 0
      g.casos++
      porMotivo.set(motivo, g)
    }
    const motivos = [...porMotivo.values()].sort((a, b) => b.centavos - a.centavos).map(g => ({ ...g, costo: g.centavos / 100 }))
    // El producto que más dinero se perdió en el periodo
    const porProducto = new Map()
    for (const m of filas) {
      const nombre = m.productos?.nombre ?? 'Sin producto'
      porProducto.set(nombre, (porProducto.get(nombre) ?? 0) + (m.costo_centavos ?? 0))
    }
    const [producto, costoProducto] = [...porProducto.entries()].sort((a, b) => b[1] - a[1])[0] ?? []
    return { filas, motivos, producto, costoProducto, costo: filas.reduce((s, m) => s + (m.costo_centavos ?? 0), 0) }
  }, [mermas])

  useEffect(() => { setPage(1) }, [filtro.desde, filtro.hasta, filtro.sucursalId])

  if (q.cargando) return <SkeletonReport />
  // Sin respuesta no hay nada que resumir: solo el aviso, en vez de un reporte en ceros.
  if (q.datos === undefined) return <AvisoError error={q.error} onReintentar={q.recargar} />
  const { filas, motivos, costo, producto, costoProducto } = r

  return (
    <>
      <AvisoError error={q.error} onReintentar={q.recargar} className="mb-6" />
      <Kpis items={[
        { icon: Trash2,   label: 'Mermas registradas', value: filas.length,              nota: 'en el periodo', mal: filas.length > 0 },
        { icon: Banknote, label: 'Costo total',        value: pesos(costo),              nota: 'producto perdido o dañado', mal: costo > 0 },
        { icon: Package,  label: 'Más perdido',        value: producto ?? '—',           nota: producto ? pesos(costoProducto) : 'sin mermas' },
        { icon: Tags,     label: 'Principal motivo',   value: motivos[0]?.motivo ?? '—', nota: motivos[0] ? `${motivos[0].casos} de ${plural(filas.length, 'merma')}` : 'sin mermas' },
      ]} />
      {/* Pocos motivos: una lista con su barra se lee mejor que una gráfica de barras sueltas */}
      <ChartCard title="Costo por motivo" subtitle={`Total: ${pesos(costo)} · ${plural(filas.length, 'merma')}`}>
        {motivos.length === 0 ? <SinDatos>Sin mermas en este periodo</SinDatos> : (
          <div className="flex flex-col gap-3.5" style={{ maxWidth: 720 }}>
            {motivos.map(m => (
              <FilaDesglose key={m.motivo} etiqueta={m.motivo} cuenta={plural(m.casos, 'merma')}
                derecha={`${pesos(m.centavos)} · ${costo ? Math.round(m.centavos / costo * 100) : 0}%`}
                pct={costo ? Math.round(m.centavos / costo * 100) : 0} color="#B42318" />
            ))}
          </div>
        )}
      </ChartCard>
      <TableCard title="Historial de mermas" exportLabel="Exportar a Excel"
        onExport={() => descargarExcel(filas.map(m => ({ folio: m.folio, fecha: new Date(m.fecha), producto: m.productos?.nombre ?? '', cantidad: m.cantidad, unidad: m.productos?.unidad ?? '', motivo: m.motivo ?? '', sucursal: nombreCorto(m.sucursal_id), costo: ((m.costo_centavos ?? 0) / 100).toFixed(2) })), 'reporte_mermas', 'Mermas', filtro.detalle + notaIncompleto(q.datos))}>
        <div className="overflow-x-auto table-card sin-acciones" tabIndex={0} role="region" aria-label="Tabla del reporte">
          <table className="table-modern">
            <thead><tr>{['Folio', 'Fecha', 'Producto', 'Cantidad', 'Motivo', 'Sucursal', 'Costo'].map(t => <th key={t}>{t}</th>)}</tr></thead>
            <tbody>
              {(imprimiendo ? filas : filas.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)).map(m => (
                <tr key={m.folio}>
                  <td data-label="Folio"><span className="folio">{m.folio}</span></td>
                  <td data-label="Fecha" className="text-xs" style={{ color: '#59636F' }}>{fecha(m.fecha)}</td>
                  <td data-label="Producto" className="font-medium" style={{ color: '#20242A' }}>{m.productos?.nombre ?? '—'}</td>
                  <td data-label="Cantidad" style={{ color: '#59636F' }}>{cantidad(m.cantidad, m.productos?.unidad)}</td>
                  <td data-label="Motivo" className="text-xs" style={{ color: '#59636F' }}>{m.motivo ?? '—'}</td>
                  <td data-label="Sucursal" style={{ color: '#59636F' }}>{nombreCorto(m.sucursal_id)}</td>
                  <td data-label="Costo" className="font-bold" style={{ color: '#B42318' }}>{pesos(m.costo_centavos)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr style={{ background: 'rgba(180,35,24,.06)', borderTop: '1px solid rgba(180,35,24,.2)' }}>
                <td data-label="" className={celdaTotal} style={{ color: '#20242A' }} colSpan={6}>Costo total de mermas</td>
                <td data-label="Total" className={celdaTotal} style={{ color: '#B42318' }}>{pesos(costo)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        {filas.length === 0 && <SinDatos>Sin mermas en este periodo</SinDatos>}
        <Pagination page={page} perPage={PAGE_SIZE} total={filas.length} onChange={setPage} />
      </TableCard>
    </>
  )
}
