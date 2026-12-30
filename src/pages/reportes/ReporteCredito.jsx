import { useMemo } from 'react'
import { HandCoins, Store, AlertTriangle, CheckCircle2 } from 'lucide-react'
import Estado from '../../components/Estado'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { SkeletonReport } from '../../components/Skeleton'
import ChartCard from '../../components/ChartCard'
import TableCard from '../../components/TableCard'
import AvisoError from '../../components/AvisoError'
import { descargarExcel } from '../../utils/excel'
import { useConsulta } from '../../hooks/useConsulta'
import { listarSaldosCredito } from '../../api/organizacion'
import { pesos, fmtDec } from '../../utils/fmt'
import { EN_GRAFICA, tooltipStyle, ejeMiles, tick, totalRow, celdaTotal } from './constantes'
import { Kpis, SinDatos } from './piezas'
import Grafica from '../../components/Grafica'
import { crecerBarras } from '../../lib/cifras'

/* ── CRÉDITO CON EL ALMACÉN ──────────────────────────────── */
export default function ReporteCredito({ filtro, nombreSucursal, nombreCorto }) {
  const q = useConsulta(listarSaldosCredito)
  const saldos = useMemo(() => (q.datos ?? [])
    .filter(s => !filtro.sucursalId || s.sucursal_id === filtro.sucursalId)
    .sort((a, b) => b.saldo_centavos - a.saldo_centavos), [q.datos, filtro.sucursalId])

  if (q.cargando) return <SkeletonReport />
  // Sin respuesta no hay nada que resumir: solo el aviso, en vez de un reporte en ceros.
  if (q.datos === undefined) return <AvisoError error={q.error} onReintentar={q.recargar} />
  const total = saldos.reduce((s, x) => s + Math.max(0, x.saldo_centavos), 0)
  const enGrafica = saldos.slice(0, EN_GRAFICA)
  const conAdeudo = saldos.filter(s => s.saldo_centavos > 0)

  return (
    <>
      <AvisoError error={q.error} onReintentar={q.recargar} className="mb-6" />
      <Kpis items={[
        { icon: HandCoins, label: 'Saldo total',           value: pesos(total),                                      nota: 'lo que se debe al almacén', mal: total > 0 },
        { icon: Store, label: 'Sucursales que deben', value: conAdeudo.length,                                  nota: `de ${saldos.length} con crédito`, mal: conAdeudo.length > 0 },
        { icon: AlertTriangle, label: 'La que más debe',       value: conAdeudo[0] ? pesos(conAdeudo[0].saldo_centavos) : '—', nota: conAdeudo[0] ? nombreCorto(conAdeudo[0].sucursal_id) : 'nadie debe' },
        { icon: CheckCircle2, label: 'No deben nada',         value: saldos.length - conAdeudo.length,                  nota: 'sin saldo pendiente' },
      ]} />
      <ChartCard title="Saldo de crédito por sucursal" subtitle={`Cargos menos abonos de los surtidos a crédito${saldos.length > EN_GRAFICA ? `. Las ${EN_GRAFICA} que más deben; todas están abajo` : ''}`}>
        {saldos.length === 0 ? <SinDatos>Sin movimientos de crédito</SinDatos> : (
          <Grafica titulo="Saldo de crédito por sucursal" datos={enGrafica.map(s => ({ n: nombreCorto(s.sucursal_id), v: s.saldo_centavos / 100 }))} etiqueta="n" valor="v">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={enGrafica.map(s => ({ id: s.sucursal_id, name: nombreCorto(s.sucursal_id), saldo: s.saldo_centavos / 100 }))} barCategoryGap="35%" maxBarSize={56}>
              <CartesianGrid strokeDasharray="3 3" stroke="#F6F2EE" vertical={false} />
              <XAxis dataKey="name" tick={tick} axisLine={false} tickLine={false} />
              <YAxis tick={tick} axisLine={false} tickLine={false} tickFormatter={ejeMiles} width={52} />
              <Tooltip separator=": " formatter={v => [fmtDec(v), 'Saldo']} contentStyle={tooltipStyle} cursor={{ fill: '#FFF1E5' }} />
              <Bar {...crecerBarras()} dataKey="saldo" fill="#8A5100" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
          </Grafica>
        )}
      </ChartCard>
      <TableCard title="Saldo por sucursal" exportLabel="Exportar a Excel"
        onExport={() => descargarExcel(saldos.map(s => ({ sucursal: nombreSucursal(s.sucursal_id), saldo: (s.saldo_centavos / 100).toFixed(2) })), 'reporte_credito', 'Lo que deben las sucursales', filtro.detalle)}>
        <table className="table-modern">
          <thead><tr>{['Sucursal', 'Saldo con el almacén', 'Estado'].map(t => <th key={t}>{t}</th>)}</tr></thead>
          <tbody>
            {saldos.map(s => (
              <tr key={s.sucursal_id}>
                <td className="font-semibold" style={{ color: '#20242A' }}>{nombreSucursal(s.sucursal_id)}</td>
                <td className="font-bold" style={{ color: s.saldo_centavos > 0 ? '#8A5100' : '#59636F' }}>{pesos(Math.abs(s.saldo_centavos))}</td>
                <td>
                  <Estado label={s.saldo_centavos > 0 ? 'Debe' : s.saldo_centavos < 0 ? 'A su favor' : 'No debe nada'} color="amber" normal={s.saldo_centavos <= 0} />
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={totalRow}>
              <td className={celdaTotal} style={{ color: '#20242A' }}>Total por pagar</td>
              <td className={celdaTotal} style={{ color: '#20242A' }}>{pesos(total)}</td>
              <td />
            </tr>
          </tfoot>
        </table>
        {saldos.length === 0 && <SinDatos>Sin movimientos de crédito</SinDatos>}
      </TableCard>
    </>
  )
}
