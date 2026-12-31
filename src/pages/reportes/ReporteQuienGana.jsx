import { useMemo } from 'react'
import { Coins, Warehouse, Store } from 'lucide-react'
import { SkeletonReport } from '../../components/Skeleton'
import TableCard from '../../components/TableCard'
import AvisoError from '../../components/AvisoError'
import { descargarExcel } from '../../utils/excel'
import { useConsulta } from '../../hooks/useConsulta'
import { listarQuienGana } from '../../api/ganancia'
import { resumenQuienGana } from '../../lib/calculos'
import { pesos } from '../../utils/fmt'
import { totalRow, celdaTotal } from './constantes'
import { Kpis, SinDatos } from './piezas'

const rojo = (n) => ({ color: n < 0 ? '#B42318' : '#20242A' })

/* ── QUIÉN GANA ──────────────────────────────────────────── */
export default function ReporteQuienGana({ filtro }) {
  const q = useConsulta(() => listarQuienGana({ desde: filtro.desde, hasta: filtro.hasta }), [filtro.desde, filtro.hasta])
  const r = useMemo(() => resumenQuienGana(q.datos, filtro.sucursalId), [q.datos, filtro.sucursalId])

  if (q.cargando) return <SkeletonReport />
  if (q.datos === undefined) return <AvisoError error={q.error} onReintentar={q.recargar} />
  return (
    <>
      <AvisoError error={q.error} onReintentar={q.recargar} className="mb-6" />
      <Kpis items={[
        { icon: Coins,     label: 'Ganancia total',        value: pesos(r.ganancia), nota: `de ${pesos(r.venta)} vendidos`, mal: r.ganancia < 0 },
        { icon: Warehouse, label: 'Es del almacén',        value: pesos(r.almacen),  nota: r.almacen === 0 && r.recibido === 0 ? 'entrega a lo que le costó' : `en lo que entregó: ${pesos(r.recibido)}`, mal: r.almacen < 0 },
        { icon: Store,     label: 'Es de tiendas y rutas', value: pesos(r.tienda),   nota: 'de lo que ya vendieron', mal: r.tienda < 0 },
      ]} />
      <p className="text-sm mb-6" style={{ color: '#59636F' }}>
        Antes de gastos y sueldos. Lo que se perdió ya está descontado.
      </p>
      <TableCard title="Por sucursal" exportLabel="Exportar a Excel"
        onExport={() => descargarExcel(r.filas.map(f => ({ sucursal: f.sucursal, vendio: (f.venta / 100).toFixed(2), gano_la_sucursal: (f.tienda / 100).toFixed(2), gano_el_almacen: (f.almacen / 100).toFixed(2), total: (f.ganancia / 100).toFixed(2) })), 'quien_gana', 'Quién gana', filtro.detalle)}>
        {/* En el teléfono, una tarjeta por sucursal: cinco columnas de dinero no caben */}
        <ul className="lista-movil sm:hidden">
          {r.filas.map(f => (
            <li key={f.id} className="lista-movil-fila">
              <span className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold" style={{ color: '#20242A' }}>{f.sucursal}</span>
                <span className="text-base font-bold flex-shrink-0" style={rojo(f.ganancia)}>{pesos(f.ganancia)}</span>
              </span>
              <span className="block text-sm mt-1" style={{ color: '#59636F' }}>Sucursal <b style={rojo(f.tienda)}>{pesos(f.tienda)}</b> · Almacén <b style={rojo(f.almacen)}>{pesos(f.almacen)}</b></span>
              <span className="block text-xs mt-1" style={{ color: '#59636F' }}>Vendió {pesos(f.venta)}</span>
            </li>
          ))}
        </ul>
        <div className="hidden sm:block overflow-x-auto" tabIndex={0} role="region" aria-label="Tabla de quién gana"><table className="table-modern">
          <thead><tr>{['Sucursal', 'Vendió', 'Ganó la sucursal', 'Ganó el almacén', 'Total'].map(t => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {r.filas.map(f => (
              <tr key={f.id}>
                <td className="font-semibold" style={{ color: '#20242A' }}>{f.sucursal}</td>
                <td>{pesos(f.venta)}</td>
                <td style={rojo(f.tienda)}>{pesos(f.tienda)}</td>
                <td style={rojo(f.almacen)}>{pesos(f.almacen)}</td>
                <td className="font-bold" style={rojo(f.ganancia)}>{pesos(f.ganancia)}</td>
              </tr>
            ))}
          </tbody>
          <tfoot><tr style={totalRow}>
            <td className={celdaTotal}>Total</td><td className={celdaTotal}>{pesos(r.venta)}</td><td className={celdaTotal}>{pesos(r.tienda)}</td>
            <td className={celdaTotal}>{pesos(r.almacen)}</td><td className={celdaTotal}>{pesos(r.ganancia)}</td>
          </tr></tfoot>
        </table></div>
        {r.filas.length === 0 && <SinDatos>Sin ventas en este periodo</SinDatos>}
        {r.filas.length > 0 && r.sinVentas > 0 && <p className="text-sm px-5 py-3" style={{ color: '#59636F' }}>{r.sinVentas === 1 ? '1 sucursal o ruta' : `${r.sinVentas} sucursales y rutas`} sin ventas en este periodo.</p>}
      </TableCard>
    </>
  )
}
